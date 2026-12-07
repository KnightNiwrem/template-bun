import { REVIEW_BUDGET } from '../reviewBudget.ts';
import type { Board } from './boardModel.ts';
import { html, type SafeHtml } from './safeHtml.ts';

const STATES_IN_LEGEND = [
  { state: 'merged', words: 'merged' },
  { state: 'in-review', words: 'open for review' },
  { state: 'built', words: 'written, not yet opened' },
  { state: 'in-progress', words: 'being written' },
  { state: 'planned', words: 'planned' },
] as const;

/** The plot runs a little past the red flag so that an oversized pull request overshoots it. */
const PLOT_FULL_LINES = 1200;

/**
 * Charts the size of every pull request in merge order against the review budget, so it can be
 * seen at a glance whether each is small enough for a person to review.
 */
export function renderSizeChart(board: Board): SafeHtml {
  const share = (lines: number): number => Math.min(100, (lines / PLOT_FULL_LINES) * 100);
  const totalLines = board.plan.reduce((total, step) => total + step.slice.estimatedLines, 0);

  return html`
    <figure class="size-chart">
      <figcaption>
        Estimated size of each pull request, in merge order
        <span class="quiet">
          about ${totalLines.toLocaleString('en-US')} authored lines in ${board.plan.length} pull requests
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
              <li class="size-bar size-bar--${step.slice.status} load--${step.reviewLoad}"
                title="${step.slice.title}: ${step.slice.estimatedLines} lines">
                <span class="size-bar__lines">${step.slice.estimatedLines}</span>
                <i style="height: ${share(step.slice.estimatedLines)}%"></i>
                <span class="size-bar__order">${index + 1}</span>
              </li>`,
          )}
        </ol>
      </div>
      <p class="legend">
        ${STATES_IN_LEGEND.filter(({ state }) =>
          board.plan.some((step) => step.slice.status === state),
        ).map(
          ({ state, words }) =>
            html`<span><i class="legend__state size-bar--${state}"><i></i></i> ${words}</span>`,
        )}
      </p>
    </figure>`;
}
