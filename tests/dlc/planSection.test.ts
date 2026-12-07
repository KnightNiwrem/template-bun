import { expect, test } from 'bun:test';
import { type Board, buildBoard, selectBoardProblem } from '../../src/dlc/board/boardModel.ts';
import { renderPlanSection } from '../../src/dlc/board/planSection.ts';
import type { SafeHtml } from '../../src/dlc/board/safeHtml.ts';
import { EXAMPLE_TODAY, loadExampleRecords } from './exampleRecords.ts';
import { buildProblem, buildRecordSet } from './recordBuilders.ts';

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
    .replace(/<title>[^<]*<\/title>/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** The table row whose heading cell starts with `recordId`. */
function rowOf(section: SafeHtml | false, recordId: string): string {
  const markup = markupOf(section);
  const idAt = markup.indexOf(`<span class="id">${recordId}</span>`, markup.indexOf('<tbody>'));
  const start = markup.lastIndexOf('<tr', idAt);
  return markup
    .slice(start, markup.indexOf('</tr>', start))
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

test('the plan table tells each slice’s reviewer its size, risk, focus, and proof', async () => {
  const plan = renderPlanSection(await exampleBoard());

  expect(rowOf(plan, 'S-002')).toBe(
    'S-002 Export endpoint behind a feature flag in-review, #44 380 medium ' +
      'The customer filter in src/invoices/exportQuery.ts, which is what keeps D-005 true ' +
      'Streaming and timeout handling in src/routes/export.ts ' +
      'End-to-end test downloading an export as two different customers ' +
      'Screenshot of the download in the staff view',
  );
  expect(rowOf(plan, 'S-004')).toContain('620 Yellow flag medium');
  expect(markupOf(plan)).toContain('<td class="lines lines--yellow-flag">');
});

test('the plan warns before the slice that makes decisions harder to change', async () => {
  const text = visibleText(renderPlanSection(await exampleBoard()));

  expect(text).toContain(
    'Last cheap moment before S-003 merges: D-001 Identifier in exported invoices D-002 CSV row layout',
  );
  expect(renderPlanSection(buildBoard(buildRecordSet(), buildProblem(), EXAMPLE_TODAY))).toBe(
    false,
  );
});
