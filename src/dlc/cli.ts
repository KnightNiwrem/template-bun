import { parseArgs } from 'node:util';
import { renderBoardHtml } from './board/boardHtml.ts';
import { buildBoard, selectBoardProblem } from './board/boardModel.ts';
import { formatReadingMeasurement, measureReadingLoad } from './board/readingLoad.ts';
import { checkBriefingReadiness } from './briefingRules.ts';
import { formatChangeMeasurement, measureChange } from './changeBudget.ts';
import { checkCitations, collectTrackedCitations } from './citationRules.ts';
import { type Finding, formatFinding, hasErrors } from './finding.ts';
import { checkLifecycleRules } from './lifecycleRules.ts';
import { DEFAULT_RECORDS_DIRECTORY, loadRecords } from './recordStore.ts';
import { checkReferences } from './referenceRules.ts';
import { checkTextBudgets } from './textBudgetRules.ts';
import { checkVisuals } from './visualRules.ts';

const DEFAULT_BOARD_FILE = 'dlc/board.html';

function todayAsIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

const USAGE = `Usage: bun run dlc <command>

Commands:
  check [--dir <path>] [--skip-citations]
      Validate lifecycle records and report findings. Citations of records in tracked files
      (dlc: followed by a record ID) are checked against the records unless skipped.
  board [<problem-id>] [--dir <path>] [--out <file>]
      Write the briefing for a problem as a self-contained HTML file, and report how many
      words it asks its reader to read before opening anything. Fails when that is a wall of
      text. The problem may be left out when exactly one is draft or accepted.
  budget --base <ref> [--head <ref>] [--format text|markdown] [--red-flag-acknowledged]
      Measure authored lines changed since the work diverged from <ref>. Without --head, the
      working tree is measured, untracked files included. Exits 1 on a red flag unless a
      human reviewer has acknowledged it.
`;

async function runCheck(commandArguments: string[]): Promise<number> {
  const { values } = parseArgs({
    args: commandArguments,
    options: {
      dir: { type: 'string', default: DEFAULT_RECORDS_DIRECTORY },
      'skip-citations': { type: 'boolean', default: false },
    },
  });
  const { records, findings: loadFindings } = await loadRecords(values.dir);
  const findings: Finding[] = [
    ...loadFindings,
    ...checkReferences(records),
    ...checkLifecycleRules(records, todayAsIsoDate()),
    ...checkVisuals(records),
    ...checkTextBudgets(records),
    ...checkBriefingReadiness(records),
  ];
  if (!values['skip-citations']) {
    findings.push(...checkCitations(await collectTrackedCitations(process.cwd()), records));
  }

  for (const finding of findings) console.log(formatFinding(finding));
  const recordCount =
    records.problems.length +
    records.contexts.length +
    records.decisions.length +
    records.slices.length;
  const errorCount = findings.filter((finding) => finding.severity === 'error').length;
  console.log(
    `${recordCount} records checked: ${errorCount} errors, ${findings.length - errorCount} warnings`,
  );
  return hasErrors(findings) ? 1 : 0;
}

async function runBoard(commandArguments: string[]): Promise<number> {
  const { values, positionals } = parseArgs({
    args: commandArguments,
    allowPositionals: true,
    options: {
      dir: { type: 'string', default: DEFAULT_RECORDS_DIRECTORY },
      out: { type: 'string', default: DEFAULT_BOARD_FILE },
    },
  });
  const { records, findings } = await loadRecords(values.dir);
  for (const finding of findings) console.error(formatFinding(finding));

  const problem = selectBoardProblem(records, positionals[0]);
  const page = renderBoardHtml(buildBoard(records, problem, todayAsIsoDate()));
  await Bun.write(values.out, page);
  console.log(`Wrote the briefing for ${problem.id} to ${values.out}`);

  const reading = measureReadingLoad(page);
  console.log(formatReadingMeasurement(reading));
  return hasErrors(findings) || reading.readingLoad === 'red-flag' ? 1 : 0;
}

async function runBudget(commandArguments: string[]): Promise<number> {
  const { values } = parseArgs({
    args: commandArguments,
    options: {
      base: { type: 'string' },
      head: { type: 'string' },
      format: { type: 'string', default: 'text' },
      'red-flag-acknowledged': { type: 'boolean', default: false },
    },
  });
  if (values.base === undefined) {
    console.error('budget needs --base <ref>, for example --base origin/main');
    return 2;
  }
  if (values.format !== 'text' && values.format !== 'markdown') {
    console.error(`--format must be text or markdown, not "${values.format}"`);
    return 2;
  }

  const measurement = await measureChange({
    repositoryDirectory: process.cwd(),
    baseRef: values.base,
    headRef: values.head,
  });
  console.log(formatChangeMeasurement(measurement, values.format));

  if (measurement.reviewLoad !== 'red-flag') return 0;
  if (values['red-flag-acknowledged']) {
    console.log('The red flag was acknowledged by a human reviewer.');
    return 0;
  }
  return 1;
}

async function main(): Promise<number> {
  const [command, ...commandArguments] = Bun.argv.slice(2);
  switch (command) {
    case 'check':
      return runCheck(commandArguments);
    case 'board':
      return runBoard(commandArguments);
    case 'budget':
      return runBudget(commandArguments);
    default:
      console.error(USAGE);
      return command === undefined || command === 'help' ? 0 : 2;
  }
}

try {
  process.exitCode = await main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
