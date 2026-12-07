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
    'Plan 4 pull requests: 1 merged, 1 open for your review, 2 waiting for your answer. ' +
      '1 is estimated above 500 lines. ' +
      'You answer the 4 asks above. ' +
      'With your answers, the agent starts what was waiting: Enable export for customers; Per-line-item export file. ' +
      'You review the 1 pull request that is open.',
  );
});

test('the plan lists pull requests in merge order with what each delivers', async () => {
  const plan = renderPlanSection(await exampleBoard());
  const beforeGuide = markupOf(plan).slice(0, markupOf(plan).indexOf('For reviewers:'));
  const rows = beforeGuide.split('<tr class="plan-row').slice(1).map(visibleText);

  expect(rows.map((row) => row.replace(/^[^>]*> /, ''))).toEqual([
    '1 Turn invoices into export rows A function turns stored invoices into CSV text, covered by property tests. 220 low Merged #41',
    "2 Export endpoint behind a feature flag Staff with the flag on can download a month of one customer's invoices. 380 medium Open, waiting for your review #44",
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
  const guide = visibleText(markup.slice(markup.lastIndexOf('<details class="fold">')));

  expect(guide).toStartWith(
    'For reviewers: where to look in each pull request, and the proof it works',
  );
  expect(guide).toContain(
    '2 Export endpoint behind a feature flag The customer filter in src/invoices/exportQuery.ts',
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
  expect(visibleText(chart)).toContain(
    'about 5,900 authored lines in 3 pull requests; roughly 15 hours of careful review at 400 lines an hour',
  );
  expect(visibleText(chart)).toContain('1,000 lines: too large to review');
  expect(visibleText(chart)).toContain('500 lines: hard to review well');
});

test('a long plan is summarised by part of the problem, with the full list folded away', () => {
  const root = buildProblem({ id: 'P-001' });
  const records = buildRecordSet({
    problems: [root, buildProblem({ id: 'P-002', title: 'Totals are retyped', partOf: 'P-001' })],
    slices: Array.from({ length: 7 }, (_, index) =>
      buildSlice({
        id: `S-00${index + 1}`,
        title: `Step ${index + 1}`,
        status: 'built',
        problem: index < 5 ? 'P-002' : 'P-001',
        estimatedLines: 100,
      }),
    ),
  });
  const plan = renderPlanSection(buildBoard(records, root, EXAMPLE_TODAY));
  const text = visibleText(plan);

  expect(text).toStartWith(
    'Plan 7 pull requests: 7 written and not yet opened. Each is estimated at 500 lines or fewer. ' +
      'The agent opens the 7 pull requests that are already written, in the order below.',
  );
  expect(text).toContain('Totals are retyped 5 500 Step 1; Step 2; Step 3; Step 4; Step 5');
  expect(text).toContain('Invoices cannot be exported 2 200 Step 6; Step 7');
  expect(markupOf(plan)).not.toContain('<details class="fold" open>');
});
