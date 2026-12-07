import { afterEach, beforeEach, expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadRecords } from '../../src/dlc/recordStore.ts';

const VALID_PROBLEM_YAML = `
id: P-001
title: Invoices cannot be exported
status: draft
statement: Finance staff retype invoice totals because there is no export.
affected: [Finance staff]
desiredOutcome: Invoices can be exported without retyping.
successSignals: [A month of invoices exports in one action]
raisedBy: user
raisedOn: 2026-11-02
`;

let recordsDirectory: string;

beforeEach(async () => {
  recordsDirectory = await mkdtemp(join(tmpdir(), 'dlc-records-'));
  await mkdir(join(recordsDirectory, 'problems'));
});

afterEach(async () => {
  await rm(recordsDirectory, { recursive: true });
});

async function writeProblemFile(fileName: string, yaml: string): Promise<void> {
  await Bun.write(join(recordsDirectory, 'problems', fileName), yaml);
}

test('loads a valid record and fills in optional lists', async () => {
  await writeProblemFile('P-001-invoice-export.yaml', VALID_PROBLEM_YAML);

  const { records, findings } = await loadRecords(recordsDirectory);

  expect(findings).toEqual([]);
  expect(records.problems).toHaveLength(1);
  expect(records.problems[0]?.title).toBe('Invoices cannot be exported');
  expect(records.problems[0]?.nonGoals).toEqual([]);
});

test('treats a records directory without folders as empty', async () => {
  const { records, findings } = await loadRecords(join(recordsDirectory, 'absent'));

  expect(findings).toEqual([]);
  expect(records).toEqual({ problems: [], contexts: [], decisions: [], slices: [] });
});

test('reports each invalid field and leaves the record out', async () => {
  const yaml = VALID_PROBLEM_YAML.replace('status: draft', 'status: finished').concat(
    'priority: high\n',
  );
  await writeProblemFile('P-001-invoice-export.yaml', yaml);

  const { records, findings } = await loadRecords(recordsDirectory);

  expect(records.problems).toEqual([]);
  expect(findings.map((finding) => finding.severity)).toEqual(['error', 'error']);
  expect(findings.map((finding) => finding.message).join('\n')).toContain('status: ');
  expect(findings.map((finding) => finding.message).join('\n')).toContain('"priority"');
});

test('reports a file that is not valid YAML', async () => {
  await writeProblemFile('P-001-invoice-export.yaml', 'id: [unclosed');

  const { records, findings } = await loadRecords(recordsDirectory);

  expect(records.problems).toEqual([]);
  expect(findings).toHaveLength(1);
  expect(findings[0]?.message).toStartWith('is not valid YAML');
});

test('reports a file name that does not start with the record ID', async () => {
  await writeProblemFile('invoice-export.yaml', VALID_PROBLEM_YAML);

  const { records, findings } = await loadRecords(recordsDirectory);

  expect(records.problems).toHaveLength(1);
  expect(findings).toHaveLength(1);
  expect(findings[0]?.message).toContain('"P-001-"');
});

test('keeps the first record when two files share an ID', async () => {
  await writeProblemFile('P-001-first.yaml', VALID_PROBLEM_YAML);
  await writeProblemFile('P-001-second.yaml', VALID_PROBLEM_YAML);

  const { records, findings } = await loadRecords(recordsDirectory);

  expect(records.problems).toHaveLength(1);
  expect(findings).toHaveLength(1);
  expect(findings[0]?.subject).toEndWith('P-001-second.yaml');
  expect(findings[0]?.message).toContain('duplicates the ID P-001');
});
