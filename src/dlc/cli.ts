import { parseArgs } from 'node:util';
import { type Finding, formatFinding, hasErrors } from './finding.ts';
import { checkLifecycleRules } from './lifecycleRules.ts';
import { DEFAULT_RECORDS_DIRECTORY, loadRecords } from './recordStore.ts';
import { checkReferences } from './referenceRules.ts';

const USAGE = `Usage: bun run dlc <command>

Commands:
  check [--dir <path>]   Validate lifecycle records and report findings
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

async function main(): Promise<number> {
  const [command, ...commandArguments] = Bun.argv.slice(2);
  switch (command) {
    case 'check':
      return runCheck(commandArguments);
    default:
      console.error(USAGE);
      return command === undefined || command === 'help' ? 0 : 2;
  }
}

process.exitCode = await main();
