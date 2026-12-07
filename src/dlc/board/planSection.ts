import type { Board, PlanStep } from './boardModel.ts';
import { html, type SafeHtml } from './safeHtml.ts';
import { renderSizeChart } from './sizeChart.ts';
import { listNextSteps } from './standing.ts';

/**
 * The plan as the reader needs it first: what happens next and who does it, every pull request
 * drawn against the review budget with the state it is in, and the last cheap moment to change a
 * decision. The pull requests one by one are background, in `pullRequestList.ts`.
 */
export function renderPlanSection(board: Board): SafeHtml | false {
  if (board.plan.length === 0) return false;
  const nextSteps = listNextSteps(board);

  return html`
    <section class="section" id="plan">
      <h2>What happens next</h2>
      ${
        nextSteps.length > 0 &&
        html`
          <ol class="next-steps">
            ${nextSteps.map((step) => html`<li>${step}</li>`)}
          </ol>`
      }
      <div class="panel">${renderSizeChart(board)}</div>
      ${board.plan.map(renderHardeningCheckpoint)}
    </section>`;
}

function renderHardeningCheckpoint(step: PlanStep, index: number): SafeHtml | false {
  if (step.hardeningDecisions.length === 0 || step.slice.status === 'merged') return false;

  return html`
    <p class="checkpoint">
      <strong>Last cheap moment to change your mind is before pull request ${index + 1} merges:</strong>
      ${step.hardeningDecisions.map((decision) => decision.title).join('; ')}
    </p>`;
}
