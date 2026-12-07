import { REVIEW_BUDGET } from '../reviewBudget.ts';
import type { Board, PlanStep } from './boardModel.ts';
import { html, type SafeHtml } from './safeHtml.ts';
import { isWaitingForAnAnswer } from './standing.ts';

const STATES_IN_LEGEND = [
  { state: 'merged', words: 'merged' },
  { state: 'in-review', words: 'open for your review' },
  { state: 'built', words: 'written, not yet opened' },
  { state: 'in-progress', words: 'being written' },
  { state: 'planned', words: 'planned' },
  { state: 'waiting', words: 'waiting for your answer' },
] as const;

const FLAGS_IN_LEGEND = [
  { load: 'yellow-flag', words: `above ${REVIEW_BUDGET.yellowFlagAboveLines} lines` },
  {
    load: 'red-flag',
    words: `above ${REVIEW_BUDGET.redFlagAboveLines.toLocaleString('en-US')} lines`,
  },
] as const;

type ChartState = (typeof STATES_IN_LEGEND)[number]['state'];

/**
 * How many lines an hour a reviewer can read before finding far fewer defects, from SmartBear's
 * study of code review at Cisco. Used to turn a plan's size into the review time it asks for.
 */
const CAREFUL_REVIEW_LINES_PER_HOUR = 400;

/** The plot runs a little past the red flag so that an oversized pull request overshoots it. */
const PLOT_FULL_LINES = 1200;

/**
 * Charts the size of every pull request in merge order against the review budget, so it can be
 * seen at a glance whether each is small enough for a person to review. The legend counts the
 * pull requests in each state, which is where the plan stands.
 */
export function renderSizeChart(board: Board): SafeHtml {
  const share = (lines: number): number => Math.min(100, (lines / PLOT_FULL_LINES) * 100);
  const totalLines = board.plan.reduce((total, step) => total + step.slice.estimatedLines, 0);
  const stateOf = (step: PlanStep): ChartState | 'dropped' =>
    isWaitingForAnAnswer(step) ? 'waiting' : step.slice.status;
  const count = board.plan.length;

  return html`
    <figure class="size-chart">
      <figcaption>
        ${count} pull ${count === 1 ? 'request' : 'requests'} in merge order
        <span class="quiet">
          about ${totalLines.toLocaleString('en-US')} lines, roughly
          ${Math.ceil(totalLines / CAREFUL_REVIEW_LINES_PER_HOUR)} hours of careful review
        </span>
      </figcaption>
      <div class="size-chart__plot">
        <span class="size-chart__flag" style="bottom: ${share(REVIEW_BUDGET.redFlagAboveLines)}%">
          ${REVIEW_BUDGET.redFlagAboveLines.toLocaleString('en-US')} lines: too large to review
        </span>
        <span class="size-chart__flag" style="bottom: ${share(REVIEW_BUDGET.yellowFlagAboveLines)}%">
          ${REVIEW_BUDGET.yellowFlagAboveLines} lines: hard to review well
        </span>
        <ol class="size-chart__bars">
          ${board.plan.map(
            (step, index) => html`
              <li class="size-bar size-bar--${stateOf(step)} load--${step.reviewLoad}"
                title="${step.slice.title}: ${step.slice.estimatedLines} lines">
                <span class="size-bar__lines" aria-hidden="true">${step.slice.estimatedLines}</span>
                <i style="height: ${share(step.slice.estimatedLines)}%"></i>
                <span class="size-bar__order" aria-hidden="true">${index + 1}</span>
              </li>`,
          )}
        </ol>
      </div>
      <p class="legend">
        ${STATES_IN_LEGEND.map(({ state, words }) => ({
          state,
          words,
          count: board.plan.filter((step) => stateOf(step) === state).length,
        }))
          .filter((entry) => entry.count > 0)
          .map(
            (entry) =>
              html`<span><i class="legend__state size-bar--${entry.state}"><i></i></i> ${entry.count} ${entry.words}</span>`,
          )}
        ${FLAGS_IN_LEGEND.map(({ load, words }) => ({
          load,
          words,
          count: board.plan.filter((step) => step.reviewLoad === load).length,
        }))
          .filter((entry) => entry.count > 0)
          .map(
            (entry) =>
              html`<span><i class="legend__state load--${entry.load}"><i></i></i> ${entry.count} ${entry.words}</span>`,
          )}
      </p>
    </figure>`;
}
