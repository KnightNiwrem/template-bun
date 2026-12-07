import type { Slice } from '../records.ts';
import { listAsks } from './asks.ts';
import type { Board, PlanStep } from './boardModel.ts';

const plural = (count: number, singular: string, pluralForm = `${singular}s`): string =>
  `${count} ${count === 1 ? singular : pluralForm}`;

/** Whether a pull request cannot start until the user answers a decision. */
export function isWaitingForAnAnswer(step: PlanStep): boolean {
  return step.blockedByDecisionIds.length > 0;
}

/** What happens next and who does it, in the order it happens, as short sentences. */
export function listNextSteps(board: Board): string[] {
  const askCount = listAsks(board).length;
  const ready = (state: Slice['status']): number =>
    board.plan.filter((step) => step.slice.status === state && !isWaitingForAnAnswer(step)).length;
  const toBuildCount = ready('planned') + ready('in-progress');
  const startable = board.plan.filter(
    (step) => isWaitingForAnAnswer(step) && step.slice.status === 'planned',
  );

  return [
    askCount > 0 ? `You answer the ${askCount === 1 ? 'ask' : `${askCount} asks`} above.` : '',
    startable.length > 0
      ? `The agent then starts the ${plural(startable.length, 'pull request')} that ${startable.length === 1 ? 'was' : 'were'} waiting for your answers.`
      : '',
    ready('built') > 0
      ? ready('built') === 1
        ? 'The agent opens the pull request that is already written, for your review.'
        : `The agent opens the ${ready('built')} written pull requests one at a time for your review.`
      : '',
    toBuildCount > 0
      ? `The agent builds the ${plural(toBuildCount, 'pull request')} that ${toBuildCount === 1 ? 'waits' : 'wait'} on nothing.`
      : '',
  ].filter((step) => step !== '');
}
