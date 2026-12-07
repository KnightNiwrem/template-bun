import { describe, expect, test } from 'bun:test';
import { cardsInForce, listAsks, workHeldUpBy } from '../../src/dlc/board/asks.ts';
import { type Board, buildBoard, selectBoardProblem } from '../../src/dlc/board/boardModel.ts';
import { describeWorkAhead, tellNextSteps } from '../../src/dlc/board/standing.ts';
import { EXAMPLE_TODAY, loadExampleRecords } from './exampleRecords.ts';
import { buildFact, buildProblem, buildRecordSet, buildSlice } from './recordBuilders.ts';

async function exampleBoard(): Promise<Board> {
  const records = await loadExampleRecords();
  return buildBoard(records, selectBoardProblem(records), EXAMPLE_TODAY);
}

describe('asks', () => {
  test('come costliest decision first, then re-confirmations, questions, and reviews', async () => {
    const asks = listAsks(await exampleBoard());

    expect(asks.map((ask) => (ask.kind === 'decide' ? ask.card.decision.id : ask.kind))).toEqual([
      'D-001',
      'D-002',
      'D-004',
      'answer',
      'review',
    ]);
  });

  test('start with confirming the problem while any statement is a draft', () => {
    const root = buildProblem({ status: 'draft' });
    const records = buildRecordSet({
      problems: [root, buildProblem({ id: 'P-002', partOf: 'P-001', status: 'draft' })],
    });

    const [first, ...rest] = listAsks(buildBoard(records, root, EXAMPLE_TODAY));

    expect(first?.kind).toBe('confirm-problems');
    expect(first?.kind === 'confirm-problems' && first.problems.map((p) => p.id)).toEqual([
      'P-001',
      'P-002',
    ]);
    expect(rest).toEqual([]);
  });

  test('name the work a decision holds up by title, and list decisions in force', async () => {
    const board = await exampleBoard();
    const [first] = listAsks(board);

    expect(first?.kind === 'decide' && workHeldUpBy(board, first.card)).toEqual([
      'Enable export for customers',
      'Per-line-item export file',
    ]);
    expect(cardsInForce(board).map((card) => card.decision.id)).toEqual(['D-003', 'D-005']);
  });
});

describe('next steps', () => {
  const doesOf = (board: Board): string[] =>
    (tellNextSteps(board)?.steps ?? []).map((step) => `${step.who}: ${step.does}`);

  test('tell what happens next as turns between the reader and the agent', async () => {
    expect(doesOf(await exampleBoard())).toEqual([
      'You: Answer the 5 asks above',
      'The agent: Starts the 2 pull requests that waited for your answers',
      'You: Review each one as it opens, with its guide',
    ]);
  });

  test('have the agent open what is written and build what is left', () => {
    const records = buildRecordSet({
      contexts: [buildFact()],
      slices: [
        buildSlice({ id: 'S-001', status: 'built' }),
        buildSlice({ id: 'S-002', status: 'in-progress' }),
        buildSlice({ id: 'S-003' }),
        buildSlice({ id: 'S-004', status: 'built' }),
      ],
    });

    expect(doesOf(buildBoard(records, buildProblem(), EXAMPLE_TODAY))).toEqual([
      'The agent: Opens the 2 written pull requests, one at a time',
      'The agent: Builds the 2 pull requests that wait on nothing',
      'You: Review each one as it opens, with its guide',
    ]);
  });

  test('are left out when nothing is left to do', () => {
    const records = buildRecordSet({ slices: [buildSlice({ status: 'merged' })] });

    expect(tellNextSteps(buildBoard(records, buildProblem(), EXAMPLE_TODAY))).toBeUndefined();
  });
});

describe('work ahead', () => {
  test('says how far the work has run and the review it will ask for', async () => {
    const written = buildRecordSet({
      slices: [
        buildSlice({ id: 'S-001', status: 'built', estimatedLines: 400 }),
        buildSlice({ id: 'S-002', status: 'built', estimatedLines: 401 }),
        buildSlice({ id: 'S-003', estimatedLines: 10 }),
      ],
    });

    expect(describeWorkAhead(await exampleBoard())).toBe(
      '4 pull requests: 1 merged, 1 open for your review. About 3 hours of your review ahead.',
    );
    expect(describeWorkAhead(buildBoard(written, buildProblem(), EXAMPLE_TODAY))).toBe(
      '3 pull requests: 2 written and not yet opened, none merged. About 3 hours of your review ahead.',
    );
    expect(
      describeWorkAhead(buildBoard(buildRecordSet(), buildProblem(), EXAMPLE_TODAY)),
    ).toBeUndefined();
  });
});
