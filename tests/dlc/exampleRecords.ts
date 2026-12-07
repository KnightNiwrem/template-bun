import { loadRecords } from '../../src/dlc/recordStore.ts';
import type { RecordSet } from '../../src/dlc/records.ts';

/** The worked example that ships with the development-lifecycle skill. */
export const EXAMPLE_RECORDS_DIRECTORY = '.agents/skills/development-lifecycle/example';

/** A date after the example's decisions were made and before any of its review dates. */
export const EXAMPLE_TODAY = '2026-12-07';

export async function loadExampleRecords(): Promise<RecordSet> {
  const { records, findings } = await loadRecords(EXAMPLE_RECORDS_DIRECTORY);
  if (findings.length > 0) {
    throw new Error(`The example records do not load cleanly: ${JSON.stringify(findings)}`);
  }
  return records;
}
