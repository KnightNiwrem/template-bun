import { join } from 'node:path';
import { classifyReviewLoad, REVIEW_BUDGET, type ReviewLoad } from './reviewBudget.ts';

/**
 * Measures how many authored lines a change touches, so a pull request can be kept small enough
 * for a human to review. Files marked `linguist-generated` in `.gitattributes` are reported but
 * not counted; that attribute also collapses them in GitHub's diff view.
 */

export type FileChange = {
  path: string;
  /** Added plus deleted lines; zero for binary files. */
  changedLines: number;
  generated: boolean;
};

export type ChangeMeasurement = {
  files: FileChange[];
  authoredChangedLines: number;
  generatedChangedLines: number;
  reviewLoad: ReviewLoad;
};

export type ChangeRange = {
  repositoryDirectory: string;
  /** The change is measured from where the head diverged from this ref. */
  baseRef: string;
  /** A commit to measure up to; when omitted, the working tree including untracked files. */
  headRef?: string;
};

export async function measureChange(range: ChangeRange): Promise<ChangeMeasurement> {
  const { repositoryDirectory, baseRef, headRef } = range;
  const git = (...gitArguments: string[]) => runGit(repositoryDirectory, gitArguments);

  const mergeBase = (await git('merge-base', baseRef, headRef ?? 'HEAD')).trim();
  const diffTarget = headRef === undefined ? [] : [headRef];
  const lineCounts = parseNumstat(
    await git('diff', '--numstat', '-z', '-M', mergeBase, ...diffTarget),
  );

  if (headRef === undefined) {
    const untrackedPaths = splitNulTerminated(
      await git('ls-files', '--others', '--exclude-standard', '-z'),
    );
    for (const path of untrackedPaths) {
      lineCounts.push({ path, changedLines: await countLines(join(repositoryDirectory, path)) });
    }
  }

  const paths = lineCounts.map((lineCount) => lineCount.path);
  const generatedPaths =
    paths.length === 0
      ? new Set<string>()
      : parseGeneratedPaths(
          await runGit(
            repositoryDirectory,
            ['check-attr', '-z', '--stdin', 'linguist-generated'],
            `${paths.join('\0')}\0`,
          ),
        );

  return summariseChange(
    lineCounts.map((lineCount) => ({
      ...lineCount,
      generated: generatedPaths.has(lineCount.path),
    })),
  );
}

export function summariseChange(files: readonly FileChange[]): ChangeMeasurement {
  const sumLines = (selected: readonly FileChange[]): number =>
    selected.reduce((total, file) => total + file.changedLines, 0);
  const authoredChangedLines = sumLines(files.filter((file) => !file.generated));

  return {
    files: [...files].sort((left, right) => right.changedLines - left.changedLines),
    authoredChangedLines,
    generatedChangedLines: sumLines(files.filter((file) => file.generated)),
    reviewLoad: classifyReviewLoad(authoredChangedLines),
  };
}

/**
 * Reads `git diff --numstat -z`. A plain entry is `added<TAB>deleted<TAB>path<NUL>`; a rename is
 * `added<TAB>deleted<TAB><NUL>oldPath<NUL>newPath<NUL>`; binary files report `-` for both counts.
 */
export function parseNumstat(numstatOutput: string): { path: string; changedLines: number }[] {
  const lineCounts: { path: string; changedLines: number }[] = [];
  const entries = splitNulTerminated(numstatOutput);

  for (let index = 0; index < entries.length; index += 1) {
    const [added, deleted, plainPath] = (entries[index] ?? '').split('\t');
    if (added === undefined || deleted === undefined || plainPath === undefined) {
      throw new Error(`Unexpected git numstat entry: ${JSON.stringify(entries[index])}`);
    }
    // A rename leaves the path empty and puts the old and new paths in the next two entries.
    const path = plainPath === '' ? entries[index + 2] : plainPath;
    if (plainPath === '') index += 2;
    if (path === undefined) throw new Error('git numstat ended inside a rename entry');

    const isBinary = added === '-' || deleted === '-';
    lineCounts.push({ path, changedLines: isBinary ? 0 : Number(added) + Number(deleted) });
  }
  return lineCounts;
}

/** Reads `git check-attr -z`, whose output repeats `path<NUL>attribute<NUL>value<NUL>`. */
export function parseGeneratedPaths(checkAttrOutput: string): Set<string> {
  const fields = splitNulTerminated(checkAttrOutput);
  const generatedPaths = new Set<string>();
  for (let index = 0; index + 2 < fields.length; index += 3) {
    const path = fields[index];
    const value = fields[index + 2];
    if (path !== undefined && (value === 'set' || value === 'true')) generatedPaths.add(path);
  }
  return generatedPaths;
}

const REVIEW_LOAD_LABEL: Record<ReviewLoad, string> = {
  'within-budget': 'within budget',
  'yellow-flag': 'YELLOW FLAG: hard to review well; split it if a seam exists',
  'red-flag': 'RED FLAG: too large for a human review; split it',
};

const LISTED_FILE_COUNT = 5;

export function formatChangeMeasurement(
  measurement: ChangeMeasurement,
  format: 'text' | 'markdown',
): string {
  const { authoredChangedLines, generatedChangedLines, reviewLoad, files } = measurement;
  const headline = `${authoredChangedLines} authored lines changed: ${REVIEW_LOAD_LABEL[reviewLoad]}`;
  const thresholds = `yellow flag above ${REVIEW_BUDGET.yellowFlagAboveLines}, red flag above ${REVIEW_BUDGET.redFlagAboveLines}`;
  const largestAuthoredFiles = files
    .filter((file) => !file.generated && file.changedLines > 0)
    .slice(0, LISTED_FILE_COUNT);
  const generatedNote =
    generatedChangedLines > 0
      ? `${generatedChangedLines} lines in generated files are not counted.`
      : undefined;

  if (format === 'markdown') {
    return [
      `**Review size:** ${headline} (${thresholds}).`,
      ...(generatedNote === undefined ? [] : [generatedNote]),
      '',
      '| Lines | Largest authored files |',
      '| ---: | :--- |',
      ...largestAuthoredFiles.map((file) => `| ${file.changedLines} | \`${file.path}\` |`),
    ].join('\n');
  }
  return [
    `Change budget: ${headline}`,
    `  (${thresholds})`,
    ...largestAuthoredFiles.map(
      (file) => `  ${String(file.changedLines).padStart(5)}  ${file.path}`,
    ),
    ...(generatedNote === undefined ? [] : [`  ${generatedNote}`]),
  ].join('\n');
}

function splitNulTerminated(output: string): string[] {
  return output.split('\0').slice(0, -1);
}

async function countLines(filePath: string): Promise<number> {
  const bytes = await Bun.file(filePath).bytes();
  if (bytes.includes(0)) return 0; // binary content has no reviewable lines
  if (bytes.length === 0) return 0;
  const newlineCount = bytes.reduce((count, byte) => (byte === 0x0a ? count + 1 : count), 0);
  return bytes.at(-1) === 0x0a ? newlineCount : newlineCount + 1;
}

async function runGit(
  repositoryDirectory: string,
  gitArguments: string[],
  standardInput?: string,
): Promise<string> {
  const subprocess = Bun.spawn(['git', ...gitArguments], {
    cwd: repositoryDirectory,
    stdin: standardInput === undefined ? 'ignore' : new TextEncoder().encode(standardInput),
    stdout: 'pipe',
    stderr: 'pipe',
  });
  const [output, errorOutput, exitCode] = await Promise.all([
    new Response(subprocess.stdout).text(),
    new Response(subprocess.stderr).text(),
    subprocess.exited,
  ]);
  if (exitCode !== 0) {
    throw new Error(`git ${gitArguments.join(' ')} failed: ${errorOutput.trim()}`);
  }
  return output;
}
