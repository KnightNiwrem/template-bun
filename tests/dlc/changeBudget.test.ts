import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { mkdtemp, rename, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  formatChangeMeasurement,
  measureChange,
  parseGeneratedPaths,
  parseNumstat,
  summariseChange,
} from '../../src/dlc/changeBudget.ts';

describe('parseNumstat', () => {
  test('sums added and deleted lines per file', () => {
    expect(parseNumstat('3\t1\tsrc/a.ts\x0010\t0\tdocs/b c.md\x00')).toEqual([
      { path: 'src/a.ts', changedLines: 4 },
      { path: 'docs/b c.md', changedLines: 10 },
    ]);
  });

  test('reports a rename under its new path', () => {
    expect(parseNumstat('2\t2\t\x00old.ts\x00new.ts\x001\t0\tother.ts\x00')).toEqual([
      { path: 'new.ts', changedLines: 4 },
      { path: 'other.ts', changedLines: 1 },
    ]);
  });

  test('counts no lines for a binary file', () => {
    expect(parseNumstat('-\t-\tlogo.png\x00')).toEqual([{ path: 'logo.png', changedLines: 0 }]);
  });

  test('rejects output it does not understand', () => {
    expect(() => parseNumstat('garbage\x00')).toThrow('Unexpected git numstat entry');
  });
});

test('parseGeneratedPaths keeps only paths whose attribute is set', () => {
  const checkAttrOutput = [
    ['bun.lock', 'linguist-generated', 'set'],
    ['src/a.ts', 'linguist-generated', 'unspecified'],
    ['api.gen.ts', 'linguist-generated', 'true'],
    ['vendored.ts', 'linguist-generated', 'unset'],
  ]
    .map((fields) => `${fields.join('\x00')}\x00`)
    .join('');

  expect(parseGeneratedPaths(checkAttrOutput)).toEqual(new Set(['bun.lock', 'api.gen.ts']));
});

describe('summariseChange', () => {
  const authored = (changedLines: number) => ({ path: 'src/a.ts', changedLines, generated: false });

  test('counts only authored lines against the budget', () => {
    const measurement = summariseChange([
      authored(400),
      { path: 'bun.lock', changedLines: 5000, generated: true },
    ]);

    expect(measurement.authoredChangedLines).toBe(400);
    expect(measurement.generatedChangedLines).toBe(5000);
    expect(measurement.reviewLoad).toBe('within-budget');
    expect(measurement.files.map((file) => file.path)).toEqual(['bun.lock', 'src/a.ts']);
  });

  test('raises a yellow flag above 500 lines and a red flag above 1000', () => {
    expect(summariseChange([authored(500)]).reviewLoad).toBe('within-budget');
    expect(summariseChange([authored(501)]).reviewLoad).toBe('yellow-flag');
    expect(summariseChange([authored(1000)]).reviewLoad).toBe('yellow-flag');
    expect(summariseChange([authored(1001)]).reviewLoad).toBe('red-flag');
  });
});

test('formatChangeMeasurement lists the largest authored files and notes generated lines', () => {
  const measurement = summariseChange([
    { path: 'src/small.ts', changedLines: 20, generated: false },
    { path: 'src/large.ts', changedLines: 600, generated: false },
    { path: 'bun.lock', changedLines: 90, generated: true },
  ]);

  expect(formatChangeMeasurement(measurement, 'text')).toBe(
    [
      'Change budget: 620 authored lines changed: YELLOW FLAG: hard to review well; split it if a seam exists',
      '  (yellow flag above 500, red flag above 1000)',
      '    600  src/large.ts',
      '     20  src/small.ts',
      '  90 lines in generated files are not counted.',
    ].join('\n'),
  );
  expect(formatChangeMeasurement(measurement, 'markdown')).toContain('| 600 | `src/large.ts` |');
});

describe('measureChange', () => {
  let repositoryDirectory: string;

  async function git(...gitArguments: string[]): Promise<void> {
    const identity = ['-c', 'user.name=Test', '-c', 'user.email=test@example.com'];
    const subprocess = Bun.spawn(['git', ...identity, ...gitArguments], {
      cwd: repositoryDirectory,
      stdout: 'ignore',
      stderr: 'inherit',
    });
    expect(await subprocess.exited).toBe(0);
  }

  async function writeFile(path: string, lineCount: number, linePrefix = 'line'): Promise<void> {
    const lines = Array.from({ length: lineCount }, (_, index) => `${linePrefix} ${index}`);
    await Bun.write(join(repositoryDirectory, path), `${lines.join('\n')}\n`);
  }

  beforeEach(async () => {
    repositoryDirectory = await mkdtemp(join(tmpdir(), 'dlc-budget-'));
    await git('init', '--quiet', '--initial-branch=main');
    await Bun.write(join(repositoryDirectory, '.gitattributes'), 'deps.lock linguist-generated\n');
    await writeFile('kept.ts', 10);
    await writeFile('moved.ts', 30);
    await writeFile('deps.lock', 5);
    await git('add', '--all');
    await git('commit', '--quiet', '--message=base');
    await git('checkout', '--quiet', '-b', 'work');
  });

  afterEach(async () => {
    await rm(repositoryDirectory, { recursive: true });
  });

  test('measures committed, uncommitted, and untracked work since the base', async () => {
    await writeFile('kept.ts', 12);
    await git('commit', '--quiet', '--all', '--message=extend kept');
    await rename(join(repositoryDirectory, 'moved.ts'), join(repositoryDirectory, 'renamed.ts'));
    await writeFile('deps.lock', 400, 'dependency');
    await git('add', '--all');
    await writeFile('untracked.ts', 7);

    const measurement = await measureChange({ repositoryDirectory, baseRef: 'main' });

    expect(measurement.files).toEqual([
      { path: 'deps.lock', changedLines: 405, generated: true },
      { path: 'untracked.ts', changedLines: 7, generated: false },
      { path: 'kept.ts', changedLines: 2, generated: false },
      { path: 'renamed.ts', changedLines: 0, generated: false },
    ]);
    expect(measurement.authoredChangedLines).toBe(9);
    expect(measurement.reviewLoad).toBe('within-budget');
  });

  test('measures only up to the head commit when one is given', async () => {
    await writeFile('kept.ts', 12);
    await git('commit', '--quiet', '--all', '--message=extend kept');
    await writeFile('untracked.ts', 7);

    const measurement = await measureChange({
      repositoryDirectory,
      baseRef: 'main',
      headRef: 'HEAD',
    });

    expect(measurement.files).toEqual([{ path: 'kept.ts', changedLines: 2, generated: false }]);
  });

  test('explains a base ref that git cannot resolve', async () => {
    const measuring = measureChange({ repositoryDirectory, baseRef: 'no-such-branch' });

    expect(measuring).rejects.toThrow('git merge-base no-such-branch HEAD failed');
  });
});
