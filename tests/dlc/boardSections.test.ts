import { expect, test } from 'bun:test';
import { type Board, buildBoard, selectBoardProblem } from '../../src/dlc/board/boardModel.ts';
import { renderDecisionLogSection } from '../../src/dlc/board/decisionLogSection.ts';
import { renderPlanSection } from '../../src/dlc/board/planSection.ts';
import type { SafeHtml } from '../../src/dlc/board/safeHtml.ts';
import { renderUnderstandingSection } from '../../src/dlc/board/understandingSection.ts';
import { EXAMPLE_TODAY, loadExampleRecords } from './exampleRecords.ts';
import { buildProblem, buildRecordSet, buildSlice } from './recordBuilders.ts';

async function exampleBoard(): Promise<Board> {
  const records = await loadExampleRecords();
  return buildBoard(records, selectBoardProblem(records), EXAMPLE_TODAY);
}

function markupOf(section: SafeHtml | false): string {
  return section === false ? '' : section.markup;
}

/** Collapses the template's layout whitespace so assertions can quote visible text. */
function visibleText(section: SafeHtml | false): string {
  return markupOf(section)
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

test('the plan lists slices in merge order with size, blockers, and review guidance', async () => {
  const text = visibleText(renderPlanSection(await exampleBoard()));

  expect(text.indexOf('S-001')).toBeLessThan(text.indexOf('S-002 Export endpoint'));
  expect(text).toContain('S-002 Export endpoint behind a feature flag in-review Risk medium');
  expect(text).toContain('380 lines');
  expect(text).toContain('620 lines Yellow flag: hard to review well');
  expect(text).toContain('Waits for your answer on D-001 D-002 After S-002');
  expect(text).toContain('Look closely at The flag default and rollout order');
  expect(text).toContain('Proof Export downloaded on staging by a test customer account');
});

test('the plan warns before the slice that makes decisions harder to change', async () => {
  const text = visibleText(renderPlanSection(await exampleBoard()));
  const checkpoint = text.indexOf('Last cheap moment to change these.');

  expect(checkpoint).toBeGreaterThan(text.indexOf('S-002 Export endpoint'));
  expect(checkpoint).toBeLessThan(text.indexOf('S-003 Enable export for customers'));
  expect(text).toContain(
    'Once S-003 merges they get harder to undo: D-001 Identifier in exported invoices: The first customer imports',
  );
});

test('the plan draws each slice against the budget and caps an oversized bar', () => {
  const records = buildRecordSet({
    slices: [
      buildSlice({ id: 'S-001', estimatedLines: 300 }),
      buildSlice({ id: 'S-002', estimatedLines: 5000 }),
    ],
  });
  const section = renderPlanSection(buildBoard(records, buildProblem(), EXAMPLE_TODAY));

  expect(markupOf(section)).toContain('size--within-budget');
  expect(markupOf(section)).toContain('style="width: 25%"');
  expect(markupOf(section)).toContain('size--red-flag');
  expect(markupOf(section)).toContain('style="width: 100%"');
  expect(renderPlanSection(buildBoard(buildRecordSet(), buildProblem(), EXAMPLE_TODAY))).toBe(
    false,
  );
});

test('the understanding shows the problem in full and context by kind', async () => {
  const text = visibleText(renderUnderstandingSection(await exampleBoard()));

  expect(text).toContain('Who is affected Finance staff at customer companies');
  expect(text).toContain('Solved when Export-related support tickets fall below 2 a month');
  expect(text).toContain('Not in scope A general reporting or analytics feature');
  expect(text).toContain('C-001 Invoices live in one table');
  expect(text).toContain('src/invoices/schema.ts (as of 2026-11-02)');
  expect(text).toContain(
    'C-003 The accounting tools our customers use can import CSV files. Confidence medium Verify by: Ask the five customers',
  );
  expect(text).toContain(
    'C-006 No customer has more than 5,000 invoices in a month. No longer true',
  );
  expect(text).toContain('C-004 Invoice data, including exported files, must be stored');
  expect(text).not.toContain('C-005');
});

test('the decision log tells tentative from firm and says what reopens a decision', async () => {
  const section = renderDecisionLogSection(await exampleBoard());
  const text = visibleText(section);

  expect(markupOf(section)).toContain('log__entry--decided-by-agent');
  expect(markupOf(section)).toContain('log__entry--firm');
  expect(text).toContain('D-003 CSV writer Trivial to undo Small in-house writer.');
  expect(text).toContain('Standing Tentative, decided by the agent on 2026-11-05');
  expect(text).toContain(
    'Reopen when Exports need to be parsed back in, or a second CSV producer appears',
  );
  expect(text).toContain('Standing Firm, decided by you on 2026-11-03');
  expect(text).toContain('Firm because Tenant isolation is a contractual promise');
  expect(text).not.toContain('D-001');
  expect(text).not.toContain('D-004');
});
