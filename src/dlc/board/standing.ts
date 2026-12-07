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
