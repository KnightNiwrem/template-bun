import { expect, test } from 'bun:test';
import { type Board, buildBoard, selectBoardProblem } from '../../src/dlc/board/boardModel.ts';
import { renderPlanSection } from '../../src/dlc/board/planSection.ts';
import { renderPullRequestList } from '../../src/dlc/board/pullRequestList.ts';
import { renderReviewGuide } from '../../src/dlc/board/reviewGuide.ts';
import { renderPlanMap } from '../../src/dlc/board/planMap.ts';
import { markupOf, visibleText } from './briefingText.ts';
import { EXAMPLE_TODAY, loadExampleRecords } from './exampleRecords.ts';
import { buildProblem, buildRecordSet, buildSlice } from './recordBuilders.ts';

async function exampleBoard(): Promise<Board> {
  const records = await loadExampleRecords();
  return buildBoard(records, selectBoardProblem(records), EXAMPLE_TODAY);
}

test('the plan opens with what happens next, then the chart', async () => {
  const text = visibleText(renderPlanSection(await exampleBoard()));

  expect(text).toStartWith(
    'What happens next You The agent Answer the 5 asks above ' +
      'Starts the 2 pull requests that waited for your answers Review each one as it opens, with its guide ' +
      '4 pull requests in merge order, against the 500-line review budget about 1,280 lines, roughly 4 hours of careful review',
  );
  expect(renderPlanSection(buildBoard(buildRecordSet(), buildProblem(), EXAMPLE_TODAY))).toBe(
    false,
  );
});

test('the plan warns before the pull request that makes decisions harder to change', async () => {
  const text = visibleText(renderPlanSection(await exampleBoard()));

  expect(text).toEndWith(
    'Last cheap moment to change your mind is before pull request 3 merges: Identifier in exported invoices; CSV row layout',
  );
});

test('the pull requests are listed in merge order with what each delivers', async () => {
  const markup = markupOf(renderPullRequestList(await exampleBoard()));
  const rows = markup.split('<tr class="plan-row').slice(1).map(visibleText);

  expect(rows.map((row) => row.replace(/^[^>]*> /, ''))).toEqual([
    '1 Turn invoices into export rows A function turns stored invoices into CSV text, covered by property tests. 220 low Merged #41',
    "2 Export endpoint behind a feature flag Staff with the flag on can download a month of one customer's invoices. 380 medium Open, waiting for your review #44",
    '3 Enable export for customers Every customer sees the export button and can download their invoices. 60 high Waits for your answer',
    '4 Per-line-item export file Customers can choose a second file with one row per line item. 620 medium Waits for your answer',
  ]);
  expect(markup).toContain('<td class="lines lines--yellow-flag">620</td>');
  expect(markup).not.toContain('Part of the problem');
});

test('the guide for reviewers says where to look and leaves out a column nobody filled', async () => {
  const board = await exampleBoard();
  const guide = visibleText(renderReviewGuide(board, board.plan));
  const openOnly = visibleText(
    renderReviewGuide(
      board,
      board.plan.filter((step) => step.slice.status === 'in-review'),
    ),
  );

  expect(guide).toStartWith('Pull request Look closely at Safe to skim Proof');
  expect(guide).toContain(
    '2. Export endpoint behind a feature flag about 380 lines, #44 The customer filter in src/invoices/exportQuery.ts',
  );
  expect(guide).toContain('Screenshot of the download in the staff view');
  expect(openOnly).toStartWith('Pull request Look closely at Proof 2. Export endpoint');
});

test('the plan map draws every pull request against the review budget and totals them', () => {
  const records = buildRecordSet({
    slices: [
      buildSlice({ id: 'S-001', estimatedLines: 250, status: 'merged' }),
      buildSlice({ id: 'S-002', estimatedLines: 500 }),
      buildSlice({ id: 'S-003', estimatedLines: 5000 }),
    ],
  });
  const map = markupOf(renderPlanMap(buildBoard(records, buildProblem(), EXAMPLE_TODAY)));
  const barHeights = [...map.matchAll(/<path d="M[\d.]+ ([\d.]+)V([\d.]+)Q/g)].map(
    (match) => Number(match[1]) - Number(match[2]),
  );
  const [small = 0, atBudget = 0, huge = 0] = barHeights;

  expect(atBudget / small).toBeCloseTo(2, 0);
  expect(huge / atBudget).toBeCloseTo(2.4, 0);
  expect(map).toContain('class="plan-map__pr plan-map__pr--merged load--within-budget"');
  expect(map).toContain('class="plan-map__pr plan-map__pr--planned load--red-flag"');
  expect(visibleText(map)).toStartWith(
    '3 pull requests in merge order, against the 500-line review budget ' +
      'about 5,750 lines, roughly 15 hours of careful review',
  );
  expect(visibleText(map)).toContain('1,000 lines');
  expect(visibleText(map)).toEndWith('1 merged 2 planned');
});

test('the plan map names the pull requests of a short plan, and shows what each waits for', async () => {
  const map = renderPlanMap(await exampleBoard());

  expect(visibleText(map)).toContain('2 choices harden when 3 merges');
  expect(visibleText(map)).toContain('Export endpoint behind a feature flag');
  expect(markupOf(map).match(/class="plan-map__gate"/g)).toHaveLength(2);
  expect(markupOf(map)).not.toContain('plan-map__tree');
});

test('the plan map branches the problem into its parts, one lane each', () => {
  const root = buildProblem({ id: 'P-001' });
  const records = buildRecordSet({
    problems: [
      root,
      buildProblem({ id: 'P-002', title: 'Totals are retyped', partOf: 'P-001' }),
      buildProblem({ id: 'P-003', title: 'Support exports by hand', partOf: 'P-001' }),
      buildProblem({ id: 'P-004', title: 'A part with no work yet', partOf: 'P-001' }),
    ],
    slices: [
      buildSlice({ id: 'S-001', problem: 'P-002' }),
      buildSlice({ id: 'S-002', problem: 'P-003', dependsOn: ['S-001'] }),
      buildSlice({ id: 'S-003', problem: 'P-001' }),
    ],
  });
  const map = markupOf(renderPlanMap(buildBoard(records, root, EXAMPLE_TODAY)));

  expect(map.match(/class="plan-map__branch"/g)).toHaveLength(3);
  expect(visibleText(map)).toContain(
    'Totals are retyped Support exports by hand Work across all the parts',
  );
  expect(visibleText(map)).not.toContain('A part with no work yet');
  expect(map.match(/class="plan-map__link"/g)).toHaveLength(1);
});

test('a long plan is first summed up by part of the problem', () => {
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
  const text = visibleText(renderPullRequestList(buildBoard(records, root, EXAMPLE_TODAY)));

  expect(text).toStartWith('Part of the problem Pull requests Estimated lines What they deliver');
  expect(text).toContain('Totals are retyped 5 500 Step 1; Step 2; Step 3; Step 4; Step 5');
  expect(text).toContain('Invoices cannot be exported 2 200 Step 6; Step 7');
});
