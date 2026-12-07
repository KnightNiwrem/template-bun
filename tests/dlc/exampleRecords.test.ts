import { expect, test } from 'bun:test';
import { formatFinding } from '../../src/dlc/finding.ts';
import { checkLifecycleRules } from '../../src/dlc/lifecycleRules.ts';
import { checkReferences } from '../../src/dlc/referenceRules.ts';
import { EXAMPLE_TODAY, loadExampleRecords } from './exampleRecords.ts';

test('the skill example is valid and shows each kind of warning', async () => {
  const records = await loadExampleRecords();

  expect(checkReferences(records)).toEqual([]);
  expect(checkLifecycleRules(records, EXAMPLE_TODAY).map(formatFinding)).toEqual([
    'warning D-004: needs re-confirmation: it rests on C-006, which has been invalidated',
    'warning S-003: is blocked until D-001 is answered',
    'warning S-003: is blocked until D-002 is answered',
    'warning S-004: estimates 620 lines, above the 500-line yellow flag; consider splitting it',
    'warning S-004: is blocked until D-002 is answered',
  ]);
});
