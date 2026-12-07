import { describe, expect, test } from 'bun:test';
import { buildBoard, selectBoardProblem } from '../../src/dlc/board/boardModel.ts';
import { EXAMPLE_TODAY, loadExampleRecords } from './exampleRecords.ts';
import {
  buildOpenDecision,
  buildOption,
  buildProblem,
  buildRecordSet,
  buildSlice,
  buildTentativeDecision,
} from './recordBuilders.ts';

describe('selectBoardProblem', () => {
  test('returns the only problem in progress', () => {
    const records = buildRecordSet({
      problems: [buildProblem({ id: 'P-001', status: 'resolved' }), buildProblem({ id: 'P-002' })],
    });

    expect(selectBoardProblem(records).id).toBe('P-002');
  });

  test('returns a requested problem whatever its status', () => {
    const records = buildRecordSet({ problems: [buildProblem({ status: 'resolved' })] });

    expect(selectBoardProblem(records, 'P-001').status).toBe('resolved');
    expect(() => selectBoardProblem(records, 'P-009')).toThrow('There is no problem P-009.');
  });

  test('asks which problem when none or several are in progress', () => {
    const none = buildRecordSet({ problems: [buildProblem({ status: 'invalidated' })] });
    const several = buildRecordSet({
      problems: [buildProblem({ id: 'P-001' }), buildProblem({ id: 'P-002', status: 'draft' })],
    });

    expect(() => selectBoardProblem(none)).toThrow('no draft or accepted problem');
    expect(() => selectBoardProblem(several)).toThrow('P-001 (Invoices cannot be exported), P-002');
  });
});

describe('problems that are parts of another', () => {
  const family = buildRecordSet({
    problems: [
      buildProblem({ id: 'P-001', status: 'draft' }),
      buildProblem({ id: 'P-002', partOf: 'P-001' }),
      buildProblem({ id: 'P-003', partOf: 'P-002', status: 'resolved' }),
      buildProblem({ id: 'P-004', status: 'resolved' }),
      buildProblem({ id: 'P-005', partOf: 'P-004' }),
    ],
    decisions: [
      buildOpenDecision({ id: 'D-001', problem: 'P-003' }),
      buildOpenDecision({ id: 'D-002', problem: 'P-005' }),
    ],
    slices: [buildSlice({ id: 'S-001', problem: 'P-002' })],
  });

  test('the board defaults to a problem whose parent is not in progress', () => {
    const withoutSecondFamily = { ...family, problems: family.problems.slice(0, 4) };

    expect(selectBoardProblem(withoutSecondFamily).id).toBe('P-001');
    expect(() => selectBoardProblem(family)).toThrow('name one of: P-001');
    expect(() => selectBoardProblem(family)).toThrow('P-005');
  });

  test('a board gathers the records of every part, at any depth', () => {
    const [root] = family.problems;
    if (root === undefined) throw new Error('the family has no root');

    const board = buildBoard(family, root, EXAMPLE_TODAY);

    expect(board.subProblems.map((problem) => problem.id)).toEqual(['P-002', 'P-003']);
    expect(board.decisionCards.map((card) => card.decision.id)).toEqual(['D-001']);
    expect(board.plan.map((step) => step.slice.id)).toEqual(['S-001']);
  });
});

describe('buildBoard on the worked example', () => {
  const boardOfExample = async () => {
    const records = await loadExampleRecords();
    return buildBoard(records, selectBoardProblem(records), EXAMPLE_TODAY);
  };

  test('puts decisions in lanes, costliest unanswered first', async () => {
    const board = await boardOfExample();

    expect(
      board.decisionCards.map((card) => [card.decision.id, card.lane, card.reversalCost]),
    ).toEqual([
      ['D-001', 'awaiting-answer', 'irreversible'],
      ['D-002', 'awaiting-answer', 'costly'],
      ['D-004', 'awaiting-reconfirmation', 'cheap'],
      ['D-003', 'decided-by-agent', 'trivial'],
      ['D-005', 'firm', 'cheap'],
    ]);
  });

  test('shows what each decision holds up and rests on', async () => {
    const board = await boardOfExample();
    const cardFor = (id: string) => board.decisionCards.find((card) => card.decision.id === id);

    expect(cardFor('D-002')?.waitingSliceIds).toEqual(['S-003', 'S-004']);
    expect(cardFor('D-003')?.waitingSliceIds).toEqual([]);
    expect(
      cardFor('D-004')?.reconfirmationReasons.map((reason) => [
        reason.kind,
        reason.kind === 'basis-invalidated' && reason.context.id,
      ]),
    ).toEqual([['basis-invalidated', 'C-006']]);
    expect(cardFor('D-004')?.restsOn.map((context) => context.id)).toEqual(['C-004', 'C-006']);
    expect(cardFor('D-001')?.hardensAtMergePosition).toBe(3);
    expect(cardFor('D-004')?.hardensAtMergePosition).toBeUndefined();
  });

  test('separates questions for the user from what is understood', async () => {
    const board = await boardOfExample();

    expect(board.openQuestions.map((context) => context.id)).toEqual(['C-005']);
    expect(board.understanding.map((context) => context.id)).toEqual([
      'C-001',
      'C-002',
      'C-003',
      'C-004',
      'C-006',
    ]);
  });

  test('lays out the plan with flags, blockers, and hardening points', async () => {
    const board = await boardOfExample();

    expect(
      board.plan.map((step) => [
        step.slice.id,
        step.reviewLoad,
        step.blockedByDecisionIds,
        step.hardeningDecisions.map((decision) => decision.id),
      ]),
    ).toEqual([
      ['S-001', 'within-budget', [], []],
      ['S-002', 'within-budget', [], []],
      ['S-003', 'within-budget', ['D-001', 'D-002'], ['D-001', 'D-002']],
      ['S-004', 'yellow-flag', ['D-001', 'D-002'], []],
    ]);
  });
});

describe('buildBoard', () => {
  test('orders slices by dependency before ID and leaves out dropped slices', () => {
    const records = buildRecordSet({
      slices: [
        buildSlice({ id: 'S-001', dependsOn: ['S-003'] }),
        buildSlice({ id: 'S-002', status: 'dropped' }),
        buildSlice({ id: 'S-003' }),
        buildSlice({ id: 'S-004', dependsOn: ['S-002'] }),
      ],
    });

    const board = buildBoard(records, buildProblem(), EXAMPLE_TODAY);

    expect(board.plan.map((step) => step.slice.id)).toEqual(['S-003', 'S-001', 'S-004']);
  });

  test('shows only records that belong to the problem', () => {
    const records = buildRecordSet({
      problems: [buildProblem(), buildProblem({ id: 'P-002' })],
      decisions: [buildOpenDecision({ id: 'D-001', problem: 'P-002' })],
      slices: [buildSlice({ problem: 'P-002' })],
    });

    const board = buildBoard(records, buildProblem(), EXAMPLE_TODAY);

    expect(board.decisionCards).toEqual([]);
    expect(board.plan).toEqual([]);
  });

  test('ranks unanswered decisions of equal cost by how many slices wait on them', () => {
    const records = buildRecordSet({
      decisions: [buildOpenDecision({ id: 'D-001' }), buildOpenDecision({ id: 'D-002' })],
      slices: [buildSlice({ reliesOn: ['D-002'] })],
    });

    const board = buildBoard(records, buildProblem(), EXAMPLE_TODAY);

    expect(board.decisionCards.map((card) => card.decision.id)).toEqual(['D-002', 'D-001']);
  });

  test('keeps user-made tentative decisions apart from the agent’s and from history', () => {
    const cheapOptions = [buildOption('a'), buildOption('b')];
    const records = buildRecordSet({
      decisions: [
        buildTentativeDecision({ id: 'D-001', status: 'retired' }),
        buildTentativeDecision({ id: 'D-002' }),
        buildTentativeDecision({ id: 'D-003', decidedBy: 'agent', options: cheapOptions }),
      ],
    });

    const board = buildBoard(records, buildProblem(), EXAMPLE_TODAY);

    expect(board.decisionCards.map((card) => [card.decision.id, card.lane])).toEqual([
      ['D-003', 'decided-by-agent'],
      ['D-002', 'decided-with-user'],
      ['D-001', 'history'],
    ]);
  });
});
