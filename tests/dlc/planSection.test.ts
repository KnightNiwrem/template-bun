import { expect, test } from 'bun:test';
import { type Board, buildBoard, selectBoardProblem } from '../../src/dlc/board/boardModel.ts';
import { renderPlanSection } from '../../src/dlc/board/planSection.ts';
import { renderSizeChart } from '../../src/dlc/board/sizeChart.ts';
import { markupOf, visibleText } from './briefingText.ts';
import { EXAMPLE_TODAY, loadExampleRecords } from './exampleRecords.ts';
import { buildProblem, buildRecordSet, buildSlice } from './recordBuilders.ts';

async function exampleBoard(): Promise<Board> {
  const records = await loadExampleRecords();
  return buildBoard(records, selectBoardProblem(records), EXAMPLE_TODAY);
}

test('the plan opens with where it stands and what happens next', async () => {
  const text = visibleText(renderPlanSection(await exampleBoard()));

  expect(text).toStartWith(
    'Plan 4 pull requests: 1 merged, 1 ready for your review, 2 waiting for your answer. ' +
      'You answer the 4 asks above. You review 1 pull request in the order below. ' +
      'Once you have answered, the agent starts: Enable export for customers; Per-line-item export file.',
  );
});

test('the plan lists pull requests in merge order with what each delivers', async () => {
  const plan = renderPlanSection(await exampleBoard());
  const beforeGuide = markupOf(plan).slice(0, markupOf(plan).indexOf('<details class="fold">'));
  const rows = beforeGuide.split('<tr class="plan-row').slice(1).map(visibleText);

  expect(rows.map((row) => row.replace(/^[^>]*> /, ''))).toEqual([
    '1 Turn invoices into export rows A function turns stored invoices into CSV text, covered by property tests. 220 low Merged #41',
    "2 Export endpoint behind a feature flag Staff with the flag on can download a month of one customer's invoices. 380 medium Ready for your review #44",
    '3 Enable export for customers Every customer sees the export button and can download their invoices. 60 high Waits for your answer',
    '4 Per-line-item export file Customers can choose a second file with one row per line item. 620 medium Waits for your answer',
  ]);
  expect(beforeGuide).toContain('<td class="lines lines--yellow-flag">620</td>');
});

test('the plan warns before the pull request that makes decisions harder to change', async () => {
  const text = visibleText(renderPlanSection(await exampleBoard()));

  expect(text).toContain(
    'Last cheap moment to change your mind is before pull request 3 merges: Identifier in exported invoices CSV row layout',
  );
});

test('the plan folds a guide for reviewers under the list', async () => {
  const markup = markupOf(renderPlanSection(await exampleBoard()));
  const guide = visibleText(markup.slice(markup.indexOf('<details class="fold">')));

  expect(guide).toStartWith(
    'For reviewers: where to look in each pull request, and the proof it works',
  );
  expect(guide).toContain(
    '2 Export endpoint behind a feature flag S-002 The customer filter in src/invoices/exportQuery.ts',
  );
  expect(guide).toContain('Screenshot of the download in the staff view');
  expect(renderPlanSection(buildBoard(buildRecordSet(), buildProblem(), EXAMPLE_TODAY))).toBe(
    false,
  );
});

test('the size chart draws every pull request against the review budget and totals them', () => {
  const records = buildRecordSet({
    slices: [
      buildSlice({ id: 'S-001', estimatedLines: 300, status: 'merged' }),
      buildSlice({ id: 'S-002', estimatedLines: 600 }),
      buildSlice({ id: 'S-003', estimatedLines: 5000 }),
    ],
  });
  const chart = renderSizeChart(buildBoard(records, buildProblem(), EXAMPLE_TODAY));
  const heights = [...markupOf(chart).matchAll(/<i style="height: ([\d.]+)%">/g)].map((m) => m[1]);

  expect(heights).toEqual(['25', '50', '100']);
  expect(markupOf(chart)).toContain('<li class="size-bar size-bar--merged load--within-budget"');
  expect(markupOf(chart)).toContain('<li class="size-bar size-bar--planned load--red-flag"');
  expect(visibleText(chart)).toContain('5,900 authored lines in 3 pull requests');
  expect(visibleText(chart)).toContain('1,000 lines: too large to review');
  expect(visibleText(chart)).toContain('500 lines: hard to review well');
});
