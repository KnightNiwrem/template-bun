import { parseArgs } from 'node:util';
import { formatChangeMeasurement, measureChange } from './changeBudget.ts';
import { type Finding, formatFinding, hasErrors } from './finding.ts';
import { checkLifecycleRules } from './lifecycleRules.ts';
import { DEFAULT_RECORDS_DIRECTORY, loadRecords } from './recordStore.ts';
import { checkReferences } from './referenceRules.ts';

const USAGE = `Usage: bun run dlc <command>

Commands:
  check [--dir <path>]
      Validate lifecycle records and report findings.
  budget --base <ref> [--head <ref>] [--format text|markdown] [--red-flag-acknowledged]
      Measure authored lines changed since the work diverged from <ref>. Without --head, the
      working tree is measured, untracked files included. Exits 1 on a red flag unless a
      human reviewer has acknowledged it.
`;

async function runCheck(commandArguments: string[]): Promise<number> {
  const { values } = parseArgs({
    args: commandArguments,
    options: { dir: { type: 'string', default: DEFAULT_RECORDS_DIRECTORY } },
  });
  const { records, findings: loadFindings } = await loadRecords(values.dir);
  const today = new Date().toISOString().slice(0, 10);
  const findings: Finding[] = [
    ...loadFindings,
    ...checkReferences(records),
    ...checkLifecycleRules(records, today),
  ];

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
    case 'budget':
      return runBudget(commandArguments);
    default:
      console.error(USAGE);
      return command === undefined || command === 'help' ? 0 : 2;
  }
}

process.exitCode = await main();
