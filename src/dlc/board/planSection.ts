import type { Board, PlanStep } from './boardModel.ts';
import { renderFlowDiagram } from './flowDiagram.ts';
import { html, type SafeHtml } from './safeHtml.ts';
import { renderPlanMap } from './planMap.ts';
import { tellNextSteps } from './standing.ts';

/**
 * The plan as the reader needs it first: what happens next as a flow between the reader and the
 * agent, then a map of the
 * problem's parts and their pull requests against the review budget, and the last cheap moment
 * to change a decision. The pull requests one by one are background, in `pullRequestList.ts`.
 */
export function renderPlanSection(board: Board): SafeHtml | false {
  if (board.plan.length === 0) return false;
  const nextSteps = tellNextSteps(board);

  return html`
    <section class="section" id="plan">
      <h2>What happens next</h2>
      ${nextSteps !== undefined && html`<figure class="panel">${renderFlowDiagram(nextSteps)}</figure>`}
      <div class="panel">${renderPlanMap(board)}</div>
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
