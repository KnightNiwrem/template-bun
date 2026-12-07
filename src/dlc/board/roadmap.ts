import type { Problem, Slice } from '../records.ts';
import { REVIEW_BUDGET } from '../reviewBudget.ts';
import type { Board, PlanStep } from './boardModel.ts';
import { html, type SafeHtml } from './safeHtml.ts';
import { recordId } from './scales.ts';

/**
 * Draws the plan as a roadmap: one lane per problem, and in it a card per slice in the order the
 * slices can merge. A card shows the slice's place in that order, its state, its size against the
 * review budget, and its risk. A diamond stands in front of the first slice in a lane that waits
 * for the user's answer, and a lock marks a slice whose merge makes a decision harder to change.
 */

/** The size bar runs a little past the red flag so that oversized slices visibly overshoot it. */
const BAR_FULL_LINES = 1200;

const LOCK_ICON = html`
  <svg class="icon" viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
    <rect x="3" y="7" width="10" height="7" rx="1.5" />
    <path d="M5.2 7V5a2.8 2.8 0 0 1 5.6 0v2" fill="none" stroke-width="1.6" />
  </svg>`;

const STATUS_WORD: Record<Slice['status'], string> = {
  planned: 'planned',
  'in-progress': 'in progress',
  'in-review': 'in review',
  merged: 'merged',
  dropped: 'dropped',
};

type OrderedStep = { step: PlanStep; order: number };

export function renderRoadmap(board: Board): SafeHtml {
  const orderedSteps = board.plan.map((step, index) => ({ step, order: index + 1 }));
  const problems = [board.problem, ...board.subProblems];
  const lanes = problems
    .map((problem) => ({
      problem,
      steps: orderedSteps.filter(({ step }) => step.slice.problem === problem.id),
    }))
    .filter((lane) => lane.steps.length > 0)
    .sort((left, right) => (left.steps[0]?.order ?? 0) - (right.steps[0]?.order ?? 0));

  return html`
    <div class="roadmap">${lanes.map((lane) => renderLane(lane.problem, lane.steps))}</div>`;
}

function renderLane(problem: Problem, steps: readonly OrderedStep[]): SafeHtml {
  const shownGateIds = new Set<string>();

  return html`
    <section class="lane">
      <header class="lane__head">
        <strong>${recordId(problem.id)} ${problem.title}</strong>
        <span class="lane__meta">${summariseStates(steps)}</span>
      </header>
      <ol class="blocks">
        ${steps.map(({ step, order }) => {
          const newGateIds = step.blockedByDecisionIds.filter((id) => !shownGateIds.has(id));
          for (const id of newGateIds) shownGateIds.add(id);
          return [newGateIds.map(renderGate), renderBlock(step, order)];
        })}
      </ol>
    </section>`;
}

/** Counts the lane's slices by state, in the order work moves through them. */
function summariseStates(steps: readonly OrderedStep[]): string {
  const states = ['merged', 'in-review', 'in-progress', 'planned'] as const;
  return states
    .map((state) => {
      const count = steps.filter(({ step }) => step.slice.status === state).length;
      return count === 0 ? '' : `${count} ${STATUS_WORD[state]}`;
    })
    .filter((part) => part !== '')
    .join(' · ');
}

/** An unanswered decision, standing in front of the slices that wait on it. */
function renderGate(decisionId: string): SafeHtml {
  return html`
    <li class="gate">
      <a href="#${decisionId}">
        <i aria-hidden="true"></i>
        <span class="gate__id">${decisionId}</span>
        <span class="gate__note">your call</span>
      </a>
    </li>`;
}

function renderBlock(step: PlanStep, order: number): SafeHtml {
  const { slice } = step;
  const isWaiting = step.blockedByDecisionIds.length > 0;
  const share = (lines: number): number => Math.min(100, (lines / BAR_FULL_LINES) * 100);
  const hardeningIds = step.hardeningDecisions.map((decision) => decision.id);

  return html`
    <li class="block block--${slice.status} load--${step.reviewLoad} ${isWaiting ? 'is-waiting' : ''}"
      title="${slice.outcome}">
      <div class="block__top">
        <span class="block__order">${order}</span>
        ${recordId(slice.id)}
        <span class="block__state">${isWaiting ? 'waits' : STATUS_WORD[slice.status]}</span>
      </div>
      <strong class="block__title">${slice.title}</strong>
      <div class="bar" aria-hidden="true">
        <b style="width: ${share(slice.estimatedLines)}%"></b>
        <i style="left: ${share(REVIEW_BUDGET.yellowFlagAboveLines)}%"></i>
        <i style="left: ${share(REVIEW_BUDGET.redFlagAboveLines)}%"></i>
      </div>
      <div class="block__facts">
        <span class="block__lines">${slice.estimatedLines} lines</span>
        <span>${slice.risk} risk</span>
      </div>
      ${
        hardeningIds.length > 0 &&
        html`<div class="block__lock">${LOCK_ICON} Hardens ${hardeningIds.join(', ')}</div>`
      }
    </li>`;
}
