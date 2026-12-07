import { expect, test } from 'bun:test';
import { buildBoard } from '../../src/dlc/board/boardModel.ts';
import { renderProblemParts } from '../../src/dlc/board/problemParts.ts';
import { EXAMPLE_TODAY } from './exampleRecords.ts';
import { buildOpenDecision, buildProblem, buildRecordSet, buildSlice } from './recordBuilders.ts';

test('the parts of a problem show their state, what waits in each, and how far each has got', () => {
  const root = buildProblem({ id: 'P-001', status: 'draft' });
  const records = buildRecordSet({
    problems: [
      root,
      buildProblem({ id: 'P-002', title: 'Totals are retyped by hand', partOf: 'P-001' }),
      buildProblem({
        id: 'P-003',
        title: 'Support exports for customers',
        partOf: 'P-001',
        status: 'draft',
      }),
    ],
    decisions: [buildOpenDecision({ problem: 'P-002' })],
    slices: [
      buildSlice({ id: 'S-001', problem: 'P-002', status: 'merged' }),
      buildSlice({ id: 'S-002', problem: 'P-002', status: 'in-review' }),
      buildSlice({ id: 'S-003', problem: 'P-002' }),
    ],
  });

  const parts = renderProblemParts(buildBoard(records, root, EXAMPLE_TODAY));
  const markup = parts === false ? '' : parts.markup;
  const text = markup
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  expect(text).toBe(
    '2 parts of this problem ' +
      'P-002 accepted 1 need you Totals are retyped by hand 1 of 3 slices merged ' +
      'P-003 draft Support exports for customers',
  );
  expect(markup.match(/progress__slice--\w[\w-]*/g)).toEqual([
    'progress__slice--merged',
    'progress__slice--in-review',
    'progress__slice--planned',
  ]);
  expect(renderProblemParts(buildBoard(buildRecordSet(), buildProblem(), EXAMPLE_TODAY))).toBe(
    false,
  );
});
