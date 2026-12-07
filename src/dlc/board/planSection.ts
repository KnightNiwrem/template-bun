import { REVIEW_BUDGET, type ReviewLoad } from '../reviewBudget.ts';
import type { Board, PlanStep } from './boardModel.ts';
import { renderRoadmap } from './roadmap.ts';
import { html, type SafeHtml } from './safeHtml.ts';
import { levelScale, recordId } from './scales.ts';

const REVIEW_LOAD_NOTE: Record<ReviewLoad, string> = {
  'within-budget': '',
  'yellow-flag': 'Yellow flag',
  'red-flag': 'Red flag',
};

/**
 * The plan as a roadmap of slices by problem, followed by a table that tells each slice's
 * reviewer where to look.
 */
export function renderPlanSection(board: Board): SafeHtml | false {
  if (board.plan.length === 0) return false;

  return html`
    <section class="section" id="plan">
      <h2>Plan</h2>
      <div class="panel">
        ${renderRoadmap(board)}
        <p class="legend">
          <span class="legend__order">3</span> order to merge in
          <span class="legend__bar"></span> authored lines, marks at
          ${REVIEW_BUDGET.yellowFlagAboveLines} and ${REVIEW_BUDGET.redFlagAboveLines}
          <span class="legend__gate"></span> waits for your answer
        </p>
      </div>
      ${board.plan.map(renderHardeningCheckpoint)}
      <div class="scroll">
        <table class="grid-table">
          <thead>
            <tr>
              <th>Slice</th>
              <th>Lines</th>
              <th>Risk</th>
              <th>Look closely at</th>
              <th>Proof</th>
            </tr>
          </thead>
          <tbody>
            ${board.plan.map(renderSliceRow)}
          </tbody>
        </table>
      </div>
    </section>`;
}

function renderHardeningCheckpoint(step: PlanStep): SafeHtml | false {
  if (step.hardeningDecisions.length === 0 || step.slice.status === 'merged') return false;

  return html`
    <p class="checkpoint">
      <strong>Last cheap moment before ${step.slice.id} merges:</strong>
      ${step.hardeningDecisions.map(
        (decision) => html`<span>${recordId(decision.id)} ${decision.title}</span>`,
      )}
    </p>`;
}

function renderSliceRow(step: PlanStep): SafeHtml {
  const { slice } = step;
  return html`
    <tr class="slice-row slice-row--${slice.status}">
      <th scope="row">
        ${recordId(slice.id)} ${slice.title}
        <small>${slice.status}${slice.pullRequest !== undefined && html`, ${slice.pullRequest}`}</small>
      </th>
      <td class="lines lines--${step.reviewLoad}">
        ${slice.estimatedLines}
        <small>${REVIEW_LOAD_NOTE[step.reviewLoad]}</small>
      </td>
      <td>${levelScale('', slice.risk)}</td>
      <td>${renderCellList(slice.reviewFocus)}</td>
      <td>${renderCellList(slice.proof)}</td>
    </tr>`;
}

function renderCellList(items: readonly string[]): SafeHtml {
  return html`<ul>${items.map((item) => html`<li>${item}</li>`)}</ul>`;
}
