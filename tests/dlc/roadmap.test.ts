import { expect, test } from 'bun:test';
import { type Board, buildBoard, selectBoardProblem } from '../../src/dlc/board/boardModel.ts';
import { renderRoadmap } from '../../src/dlc/board/roadmap.ts';
import { EXAMPLE_TODAY, loadExampleRecords } from './exampleRecords.ts';
import { buildProblem, buildRecordSet, buildSlice } from './recordBuilders.ts';

async function exampleBoard(): Promise<Board> {
  const records = await loadExampleRecords();
  return buildBoard(records, selectBoardProblem(records), EXAMPLE_TODAY);
}

/** Collapses layout whitespace so assertions can quote visible text. */
function visibleText(markup: string): string {
  return markup
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

test('the roadmap tells the plan in merge order, with gates where it waits for the user', async () => {
  const markup = renderRoadmap(await exampleBoard()).markup;

  expect(visibleText(markup)).toBe(
    'P-001 Customers cannot get invoice data out of the app 1 merged · 1 in review · 2 planned ' +
      '1 S-001 merged Turn invoices into export rows 220 lines low risk ' +
      '2 S-002 in review Export endpoint behind a feature flag 380 lines medium risk ' +
      'D-001 your call D-002 your call ' +
      '3 S-003 waits Enable export for customers 60 lines high risk Hardens D-001, D-002 ' +
      '4 S-004 waits Per-line-item export file 620 lines medium risk',
  );
  expect(markup).toContain('<a href="#D-001">');
  expect(markup).toContain('<li class="block block--merged load--within-budget "');
  expect(markup).toContain('<li class="block block--planned load--yellow-flag is-waiting"');
});

test('the roadmap sizes each bar against the review budget', () => {
  const records = buildRecordSet({
    slices: [
      buildSlice({ id: 'S-001', estimatedLines: 300 }),
      buildSlice({ id: 'S-002', estimatedLines: 5000 }),
    ],
  });
  const markup = renderRoadmap(buildBoard(records, buildProblem(), EXAMPLE_TODAY)).markup;
  const fills = [...markup.matchAll(/<b style="width: ([\d.]+)%">/g)].map((match) => match[1]);

  expect(fills).toEqual(['25', '100']);
});

test('the roadmap gives each problem its own lane, ordered by which starts first', () => {
  const root = buildProblem({ id: 'P-001' });
  const records = buildRecordSet({
    problems: [
      root,
      buildProblem({ id: 'P-002', title: 'Second part', partOf: 'P-001' }),
      buildProblem({ id: 'P-003', title: 'Third part', partOf: 'P-001' }),
    ],
    slices: [
      buildSlice({ id: 'S-001', problem: 'P-003' }),
      buildSlice({ id: 'S-002', problem: 'P-002', dependsOn: ['S-001'] }),
      buildSlice({ id: 'S-003', problem: 'P-003', dependsOn: ['S-002'] }),
    ],
  });

  const text = visibleText(renderRoadmap(buildBoard(records, root, EXAMPLE_TODAY)).markup);

  expect(text).toContain('P-003 Third part 2 planned 1 S-001');
  expect(text).toContain('3 S-003');
  expect(text.indexOf('P-003 Third part')).toBeLessThan(text.indexOf('P-002 Second part'));
  expect(text).not.toContain('P-001');
});
