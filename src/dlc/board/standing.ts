import { cardsInForce, cardsNeedingTheUser } from './asks.ts';
import type { Board } from './boardModel.ts';

/** Whether a stage of the work is finished, under way, waiting on the user, or not begun. */
export type StageState = 'done' | 'under-way' | 'needs-you' | 'not-started';

export type Stage = { name: string; state: StageState; note: string };

const plural = (count: number, singular: string, pluralForm = `${singular}s`): string =>
  `${count} ${count === 1 ? singular : pluralForm}`;

/**
 * Says where the work stands, as the four stages every piece of work passes through: the problem
 * is understood, the choices are made, the work is built, and a person has reviewed it.
 */
export function describeStanding(board: Board): Stage[] {
  const problems = [board.problem, ...board.subProblems];
  const unconfirmedCount = problems.filter((problem) => problem.status === 'draft').length;
  const waitingCount = cardsNeedingTheUser(board).length + board.openQuestions.length;
  const takenCount = cardsInForce(board).length;
  const slices = board.plan.map((step) => step.slice);
  const countIn = (...states: string[]): number =>
    slices.filter((slice) => states.includes(slice.status)).length;
  const openedCount = countIn('in-review', 'merged');
  const inProgressCount = countIn('in-progress');
  const mergedCount = countIn('merged');
  const inReviewCount = countIn('in-review');

  return [
    {
      name: 'Understand',
      state: unconfirmedCount > 0 ? 'needs-you' : 'done',
      note:
        unconfirmedCount > 0
          ? `${plural(unconfirmedCount, 'problem statement')} to confirm`
          : 'Problem confirmed',
    },
    {
      name: 'Decide',
      state: waitingCount > 0 ? 'needs-you' : takenCount > 0 ? 'done' : 'not-started',
      note:
        waitingCount > 0
          ? `${plural(waitingCount, 'answer')} needed, ${takenCount} decided`
          : `${takenCount} decided`,
    },
    {
      name: 'Build',
      state:
        slices.length === 0
          ? 'not-started'
          : openedCount === slices.length
            ? 'done'
            : inProgressCount + openedCount > 0
              ? 'under-way'
              : 'not-started',
      note:
        slices.length === 0
          ? 'No pull requests planned yet'
          : `${openedCount} of ${plural(slices.length, 'pull request')} opened, ${inProgressCount} in progress`,
    },
    {
      name: 'Review',
      state:
        slices.length > 0 && mergedCount === slices.length
          ? 'done'
          : inReviewCount > 0
            ? 'needs-you'
            : 'not-started',
      note:
        inReviewCount > 0
          ? `${inReviewCount} ready for your review, ${mergedCount} merged`
          : `${mergedCount} merged`,
    },
  ];
}

/** What happens next and who does it, in order, as short sentences. */
export function listNextSteps(board: Board): string[] {
  const askCount =
    cardsNeedingTheUser(board).length +
    board.openQuestions.length +
    ([board.problem, ...board.subProblems].some((problem) => problem.status === 'draft') ? 1 : 0);
  const stepsIn = (state: string) => board.plan.filter((step) => step.slice.status === state);
  const waiting = board.plan.filter((step) => step.blockedByDecisionIds.length > 0);
  const startable = (state: string) =>
    stepsIn(state).filter((step) => step.blockedByDecisionIds.length === 0).length;

  return [
    askCount > 0 ? `You answer the ${plural(askCount, 'ask')} above.` : '',
    startable('in-progress') > 0
      ? `The agent opens ${plural(startable('in-progress'), 'pull request')} in the order below.`
      : '',
    stepsIn('in-review').length > 0
      ? `You review ${plural(stepsIn('in-review').length, 'pull request')} in the order below.`
      : '',
    startable('planned') > 0
      ? `The agent builds ${plural(startable('planned'), 'planned pull request')}.`
      : '',
    waiting.length > 0
      ? `Once you have answered, the agent starts: ${waiting.map((step) => step.slice.title).join('; ')}.`
      : '',
  ].filter((step) => step !== '');
}
