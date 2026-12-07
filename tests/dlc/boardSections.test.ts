import { expect, test } from 'bun:test';
import { type Board, buildBoard, selectBoardProblem } from '../../src/dlc/board/boardModel.ts';
import { renderDecisionLogSection } from '../../src/dlc/board/decisionLogSection.ts';
import type { SafeHtml } from '../../src/dlc/board/safeHtml.ts';
import { renderUnderstandingSection } from '../../src/dlc/board/understandingSection.ts';
import { EXAMPLE_TODAY, loadExampleRecords } from './exampleRecords.ts';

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
