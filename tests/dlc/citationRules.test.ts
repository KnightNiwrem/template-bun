import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  checkCitations,
  collectTrackedCitations,
  findCitations,
} from '../../src/dlc/citationRules.ts';
import { buildFact, buildRecordSet, buildSlice, buildTentativeDecision } from './recordBuilders.ts';

// Citations are assembled here so that this file does not itself cite records that do not exist.
const cite = (recordId: string): string => `dlc:${recordId}`;

test('findCitations reports each citation with its line and ignores bare IDs', () => {
  const fileText = [
    '// Totals are rounded half-even.',
    `// Stream the file in the request (${cite('D-004')}); keep it in the EU (${cite('C-004')}).`,
    'const note = "see D-001 and P-001";',
  ].join('\n');

  expect(findCitations('src/export.ts', fileText)).toEqual([
    { recordId: 'D-004', filePath: 'src/export.ts', lineNumber: 2 },
    { recordId: 'C-004', filePath: 'src/export.ts', lineNumber: 2 },
  ]);
});

describe('checkCitations', () => {
  const citation = (recordId: string) => ({ recordId, filePath: 'AGENTS.md', lineNumber: 7 });

  test('accepts citations of records that are in force', () => {
    const records = buildRecordSet({
      contexts: [buildFact()],
      decisions: [buildTentativeDecision()],
      slices: [buildSlice()],
    });
    const citations = ['P-001', 'C-001', 'D-001', 'S-001'].map(citation);

    expect(checkCitations(citations, records)).toEqual([]);
  });

  test('reports a citation of a record that does not exist', () => {
    expect(checkCitations([citation('D-042')], buildRecordSet())).toEqual([
      { severity: 'error', subject: 'AGENTS.md:7', message: 'cites D-042, which does not exist' },
    ]);
  });

  test('warns when the cited record is no longer in force', () => {
    const records = buildRecordSet({
      contexts: [buildFact({ status: 'invalidated' })],
      decisions: [
        buildTentativeDecision({ id: 'D-001', status: 'superseded', supersededBy: 'D-003' }),
        buildTentativeDecision({ id: 'D-002', status: 'retired' }),
        buildTentativeDecision({ id: 'D-003' }),
      ],
    });
    const citations = ['C-001', 'D-001', 'D-002', 'D-003'].map(citation);

    expect(checkCitations(citations, records).map((finding) => finding.message)).toEqual([
      'cites C-001, which was invalidated; the rule here may have outlived its reason',
      'cites D-001, which was superseded by D-003; the rule here may have outlived its reason',
      'cites D-002, which was retired; the rule here may have outlived its reason',
    ]);
  });
});

describe('collectTrackedCitations', () => {
  let repositoryDirectory: string;

  async function git(...gitArguments: string[]): Promise<void> {
    const subprocess = Bun.spawn(['git', ...gitArguments], {
      cwd: repositoryDirectory,
      stdout: 'ignore',
      stderr: 'inherit',
    });
    expect(await subprocess.exited).toBe(0);
  }

  beforeEach(async () => {
    repositoryDirectory = await mkdtemp(join(tmpdir(), 'dlc-citations-'));
    await git('init', '--quiet');
  });

  afterEach(async () => {
    await rm(repositoryDirectory, { recursive: true });
  });

  test('reads tracked text files and skips untracked and binary ones', async () => {
    await Bun.write(
      join(repositoryDirectory, 'AGENTS.md'),
      `- Rule one.\n- Rule two (${cite('D-002')}).\n`,
    );
    await Bun.write(join(repositoryDirectory, 'image.bin'), new Uint8Array([0, 100, 108, 99]));
    await git('add', 'AGENTS.md', 'image.bin');
    await Bun.write(join(repositoryDirectory, 'scratch.md'), `Draft (${cite('D-009')}).\n`);

    expect(await collectTrackedCitations(repositoryDirectory)).toEqual([
      { recordId: 'D-002', filePath: 'AGENTS.md', lineNumber: 2 },
    ]);
  });
});
