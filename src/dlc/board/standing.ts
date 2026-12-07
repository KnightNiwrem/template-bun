import type { Slice } from '../records.ts';
import { cardsInForce, cardsNeedingTheUser } from './asks.ts';
import type { Board, PlanStep } from './boardModel.ts';

/** Whether a stage of the work is finished, under way, waiting on the user, or not begun. */
export type StageState = 'done' | 'under-way' | 'needs-you' | 'not-started';

export type Stage = { name: string; state: StageState; note: string };

const plural = (count: number, singular: string, pluralForm = `${singular}s`): string =>
  `${count} ${count === 1 ? singular : pluralForm}`;

function countSlicesIn(board: Board, ...states: Slice['status'][]): number {
  return board.plan.filter((step) => states.includes(step.slice.status)).length;
}

function isWaiting(step: PlanStep): boolean {
  return step.blockedByDecisionIds.length > 0;
}

/**
 * Says where the work stands, as the four stages every piece of work passes through: the problem
 * is understood, the choices are made, the work is built, and a person has reviewed it. The
 * counts of asks in the first two stages add up to the number of asks on the board.
 */
export function describeStanding(board: Board): Stage[] {
  const hasUnconfirmedProblem = [board.problem, ...board.subProblems].some(
    (problem) => problem.status === 'draft',
  );
  const openAskCount = cardsNeedingTheUser(board).length + board.openQuestions.length;
  const decidedCount = cardsInForce(board).length;
  const sliceCount = board.plan.length;
  const writtenCount = countSlicesIn(board, 'built', 'in-review', 'merged');
  const openedCount = countSlicesIn(board, 'in-review', 'merged');
  const inReviewCount = countSlicesIn(board, 'in-review');
  const mergedCount = countSlicesIn(board, 'merged');

  return [
    {
      name: 'Understand',
      state: hasUnconfirmedProblem ? 'needs-you' : 'done',
      note: hasUnconfirmedProblem ? '1 ask: confirm the problem' : 'Problem confirmed',
    },
    {
      name: 'Decide',
      state: openAskCount > 0 ? 'needs-you' : decidedCount > 0 ? 'done' : 'not-started',
      note:
        openAskCount > 0
          ? `${plural(openAskCount, 'ask')} open, ${decidedCount} decided`
          : `${decidedCount} decided`,
    },
    {
      name: 'Build',
      state: sliceCount === 0 ? 'not-started' : writtenCount === sliceCount ? 'done' : 'under-way',
      note:
        sliceCount === 0
          ? 'No pull requests planned yet'
          : `${writtenCount} of ${plural(sliceCount, 'pull request')} written`,
    },
    {
      name: 'Review',
      state:
        sliceCount > 0 && mergedCount === sliceCount
          ? 'done'
          : inReviewCount > 0
            ? 'needs-you'
            : 'not-started',
      note:
        openedCount === 0
          ? 'None opened for review yet'
          : `${inReviewCount} waiting for your review, ${mergedCount} merged`,
    },
  ];
}

/** What happens next and who does it, in the order it happens, as short sentences. */
export function listNextSteps(board: Board): string[] {
  const askCount =
    cardsNeedingTheUser(board).length +
    board.openQuestions.length +
    ([board.problem, ...board.subProblems].some((problem) => problem.status === 'draft') ? 1 : 0);
  const waiting = board.plan.filter(isWaiting);
  const ready = (state: Slice['status']): number =>
    board.plan.filter((step) => step.slice.status === state && !isWaiting(step)).length;
  const inReviewCount = countSlicesIn(board, 'in-review');
  const toBuildCount = ready('planned') + ready('in-progress');
  const startable = waiting.filter((step) => step.slice.status === 'planned');

  return [
    askCount > 0 ? `You answer the ${plural(askCount, 'ask')} above.` : '',
    startable.length > 0
      ? `With your answers, the agent starts what was waiting: ${startable.map((step) => step.slice.title).join('; ')}.`
      : '',
    ready('built') > 0
      ? `The agent opens the ${plural(ready('built'), 'pull request')} that ${ready('built') === 1 ? 'is' : 'are'} already written, in the order below.`
      : '',
    inReviewCount > 0
      ? `You review the ${plural(inReviewCount, 'pull request')} that ${inReviewCount === 1 ? 'is' : 'are'} open.`
      : '',
    toBuildCount > 0
      ? `The agent builds the ${plural(toBuildCount, 'pull request')} that ${toBuildCount === 1 ? 'waits' : 'wait'} on nothing.`
      : '',
  ].filter((step) => step !== '');
}
