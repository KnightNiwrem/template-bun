import type { Slice, Story } from '../records.ts';
import { listAsks } from './asks.ts';
import type { Board, PlanStep } from './boardModel.ts';

const plural = (count: number, singular: string, pluralForm = `${singular}s`): string =>
  `${count} ${count === 1 ? singular : pluralForm}`;

/** Whether a pull request cannot start until the user answers a decision. */
export function isWaitingForAnAnswer(step: PlanStep): boolean {
  return step.blockedByDecisionIds.length > 0;
}

/**
 * What happens next and who does it, as a story the briefing can draw: the reader's turn, then
 * the agent's, then the reader's again. Undefined when nothing is left to do.
 */
export function tellNextSteps(board: Board): Story | undefined {
  const askCount = listAsks(board).length;
  const ready = (state: Slice['status']): number =>
    board.plan.filter((step) => step.slice.status === state && !isWaitingForAnAnswer(step)).length;
  const toBuildCount = ready('planned') + ready('in-progress');
  const startableCount = board.plan.filter(
    (step) => isWaitingForAnAnswer(step) && step.slice.status === 'planned',
  ).length;
  const builtCount = ready('built');
  const you = { who: 'You', kind: 'person' } as const;
  const agent = { who: 'The agent', kind: 'system' } as const;

  const steps: Story['steps'] = [
    ...(askCount > 0
      ? [
          {
            ...you,
            id: 'answer',
            does: `Answer the ${askCount === 1 ? 'ask' : `${askCount} asks`} above`,
          },
        ]
      : []),
    ...(startableCount > 0
      ? [
          {
            ...agent,
            id: 'start',
            does: `Starts the ${plural(startableCount, 'pull request')} that waited for your answers`,
          },
        ]
      : []),
    ...(builtCount > 0
      ? [
          {
            ...agent,
            id: 'open',
            does:
              builtCount === 1
                ? 'Opens the pull request that is already written'
                : `Opens the ${builtCount} written pull requests, one at a time`,
          },
        ]
      : []),
    ...(toBuildCount > 0
      ? [
          {
            ...agent,
            id: 'build',
            does: `Builds the ${plural(toBuildCount, 'pull request')} that ${toBuildCount === 1 ? 'waits' : 'wait'} on nothing`,
          },
        ]
      : []),
    ...(startableCount + builtCount + toBuildCount > 0
      ? [{ ...you, id: 'review', does: 'Review each one as it opens, with its guide' }]
      : []),
  ];
  return steps.length === 0 ? undefined : { says: 'What happens next', steps };
}

/**
 * How many lines an hour a reviewer can read before finding far fewer defects, from SmartBear's
 * study of code review at Cisco. Used to turn the size of the work into the review time it asks
 * of the reader.
 */
export const CAREFUL_REVIEW_LINES_PER_HOUR = 400;

/**
 * How far the work has got and what it will ask of the reader, in a line: how many pull requests
 * are written or merged, and the hours of careful review still ahead. Undefined with no plan.
 */
export function describeWorkAhead(board: Board): string | undefined {
  const count = board.plan.length;
  if (count === 0) return undefined;
  const countIn = (...states: Slice['status'][]): number =>
    board.plan.filter((step) => states.includes(step.slice.status)).length;
  const mergedCount = countIn('merged');
  const linesToReview = board.plan
    .filter((step) => step.slice.status !== 'merged')
    .reduce((total, step) => total + step.slice.estimatedLines, 0);
  const hours = Math.ceil(linesToReview / CAREFUL_REVIEW_LINES_PER_HOUR);
  const progress = [
    mergedCount > 0 ? `${mergedCount} merged` : '',
    countIn('in-review') > 0 ? `${countIn('in-review')} open for your review` : '',
    countIn('built') > 0 ? `${countIn('built')} written and not yet opened` : '',
    mergedCount === 0 ? 'none merged' : '',
  ]
    .filter((part) => part !== '')
    .join(', ');

  return `${plural(count, 'pull request')}: ${progress}. About ${plural(hours, 'hour')} of your review ahead.`;
}
