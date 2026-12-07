import { expect, test } from 'bun:test';
import { buildBoard } from '../../src/dlc/board/boardModel.ts';
import { renderProblemMap } from '../../src/dlc/board/graph/problemMap.ts';
import { EXAMPLE_TODAY } from './exampleRecords.ts';
import { buildOpenDecision, buildProblem, buildRecordSet } from './recordBuilders.ts';

test('the problem map draws a problem with its parts and what waits in each', () => {
  const records = buildRecordSet({
    problems: [
      buildProblem({ id: 'P-001', title: 'Exports are missing', status: 'draft' }),
      buildProblem({ id: 'P-002', title: 'Totals are retyped by hand', partOf: 'P-001' }),
      buildProblem({ id: 'P-003', title: 'Support exports for customers', partOf: 'P-001' }),
    ],
    decisions: [buildOpenDecision({ problem: 'P-002' })],
  });
  const [root] = records.problems;
  if (root === undefined) throw new Error('no root problem');

  const map = renderProblemMap(buildBoard(records, root, EXAMPLE_TODAY));
  const markup = map === false ? '' : map.markup;

  expect(markup.match(/<g class="problem-box /g)).toHaveLength(3);
  expect(markup).toContain('<g class="problem-box problem-box--draft">');
  expect(markup.match(/class="plan-link"/g)).toHaveLength(2);
  expect(markup.match(/need you/g)).toHaveLength(1);
  expect(markup).toContain('>1 need you</text>');
  expect(renderProblemMap(buildBoard(buildRecordSet(), buildProblem(), EXAMPLE_TODAY))).toBe(false);
});
