import { describe, expect, test } from 'bun:test';
import { cardsInForce, listAsks, workHeldUpBy } from '../../src/dlc/board/asks.ts';
import { type Board, buildBoard, selectBoardProblem } from '../../src/dlc/board/boardModel.ts';
import { describeStanding, listNextSteps } from '../../src/dlc/board/standing.ts';
import { EXAMPLE_TODAY, loadExampleRecords } from './exampleRecords.ts';
import { buildFact, buildProblem, buildRecordSet, buildSlice } from './recordBuilders.ts';

async function exampleBoard(): Promise<Board> {
  const records = await loadExampleRecords();
  return buildBoard(records, selectBoardProblem(records), EXAMPLE_TODAY);
}

describe('asks', () => {
  test('come costliest decision first, then re-confirmations, then questions', async () => {
    const asks = listAsks(await exampleBoard());

    expect(asks.map((ask) => (ask.kind === 'decide' ? ask.card.decision.id : ask.kind))).toEqual([
      'D-001',
      'D-002',
      'D-004',
      'answer',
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

describe('standing', () => {
  test('says where each stage of the work is', async () => {
    expect(describeStanding(await exampleBoard())).toEqual([
      { name: 'Understand', state: 'done', note: 'Problem confirmed' },
      { name: 'Decide', state: 'needs-you', note: '4 asks open, 2 decided' },
      { name: 'Build', state: 'under-way', note: '2 of 4 pull requests written' },
      { name: 'Review', state: 'needs-you', note: '1 waiting for your review, 1 merged' },
    ]);
  });

  test('marks stages that have not begun', () => {
    const problem = buildProblem({ status: 'draft' });
    const board = buildBoard(buildRecordSet({ problems: [problem] }), problem, EXAMPLE_TODAY);

    expect(describeStanding(board).map((stage) => [stage.state, stage.note])).toEqual([
      ['needs-you', '1 ask: confirm the problem'],
      ['not-started', '0 decided'],
      ['not-started', 'No pull requests planned yet'],
      ['not-started', 'None opened for review yet'],
    ]);
  });

  test('lists what happens next and who does it', async () => {
    expect(listNextSteps(await exampleBoard())).toEqual([
      'You answer the 4 asks above.',
      'With your answers, the agent starts what was waiting: Enable export for customers; Per-line-item export file.',
      'You review the 1 pull request that is open.',
    ]);
  });

  test('has the agent open what is written and build what is left', () => {
    const records = buildRecordSet({
      contexts: [buildFact()],
      slices: [
        buildSlice({ id: 'S-001', status: 'built' }),
        buildSlice({ id: 'S-002', status: 'in-progress' }),
        buildSlice({ id: 'S-003' }),
      ],
    });

    expect(listNextSteps(buildBoard(records, buildProblem(), EXAMPLE_TODAY))).toEqual([
      'The agent opens the 1 pull request that is already written, in the order below.',
      'The agent builds the 2 pull requests that wait on nothing.',
    ]);
  });
});
