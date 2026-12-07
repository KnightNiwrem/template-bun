import type { Slice } from '../records.ts';
import { cardsNeedingTheUser } from './asks.ts';
import type { Board, PlanStep } from './boardModel.ts';

const plural = (count: number, singular: string, pluralForm = `${singular}s`): string =>
  `${count} ${count === 1 ? singular : pluralForm}`;

function countSlicesIn(board: Board, ...states: Slice['status'][]): number {
  return board.plan.filter((step) => states.includes(step.slice.status)).length;
}

function isWaiting(step: PlanStep): boolean {
  return step.blockedByDecisionIds.length > 0;
}

/**
 * Says how many pull requests are in each state, leaving out states with none: for example
 * "4 pull requests: 1 merged, 1 open for your review, 2 waiting for your answer."
 */
export function describePlanStates(board: Board): string {
  const countIn = (state: Slice['status']): number =>
    board.plan.filter((step) => step.slice.status === state && !isWaiting(step)).length;
  const described = (
    [
      [countIn('merged'), 'merged'],
      [countIn('in-review'), 'open for your review'],
      [countIn('built'), 'written and not yet opened'],
      [countIn('in-progress'), 'being written'],
      [countIn('planned'), 'planned'],
      [board.plan.filter(isWaiting).length, 'waiting for your answer'],
    ] as const
  )
    .filter(([count]) => count > 0)
    .map(([count, words]) => `${count} ${words}`);
  return `${plural(board.plan.length, 'pull request')}: ${described.join(', ')}.`;
}

/**
 * Says where the work stands in as few sentences as are worth saying. A stage with nothing to
 * report, such as a problem that is already confirmed, is left out.
 */
export function describeStanding(board: Board): string[] {
  const hasUnconfirmedProblem = [board.problem, ...board.subProblems].some(
    (problem) => problem.status === 'draft',
  );
  return [
    hasUnconfirmedProblem ? 'The problem is not yet confirmed.' : '',
    board.plan.length === 0 ? 'No pull requests are planned yet.' : describePlanStates(board),
  ].filter((sentence) => sentence !== '');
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
