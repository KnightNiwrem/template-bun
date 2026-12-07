import type { Board, PlanStep } from './boardModel.ts';
import { html, type SafeHtml } from './safeHtml.ts';

/**
 * A guide for the person reviewing: for each pull request, where to look closely, what is safe to
 * skim, and the proof that it works, so that limited attention goes to the lines that need it.
 *
 * @param steps the pull requests to cover, which must be part of the board's plan
 */
export function renderReviewGuide(board: Board, steps: readonly PlanStep[]): SafeHtml {
  const hasSkimSafe = steps.some((step) => step.slice.skimSafe.length > 0);

  return html`
    <div class="scroll">
      <table class="grid-table">
        <thead>
          <tr>
            <th>Pull request</th>
            <th>Look closely at</th>
            ${hasSkimSafe && html`<th>Safe to skim</th>`}
            <th>Proof</th>
          </tr>
        </thead>
        <tbody>
          ${steps.map(
            ({ slice }) => html`
              <tr>
                <th scope="row">
                  ${board.plan.findIndex((step) => step.slice.id === slice.id) + 1}. ${slice.title}
                  <small>
                    about ${slice.estimatedLines} lines${slice.pullRequest !== undefined && `, ${slice.pullRequest}`}
                  </small>
                </th>
                <td>${renderCellList(slice.reviewFocus)}</td>
                ${hasSkimSafe && html`<td>${renderCellList(slice.skimSafe)}</td>`}
                <td>${renderCellList(slice.proof)}</td>
              </tr>`,
          )}
        </tbody>
      </table>
    </div>`;
}

function renderCellList(items: readonly string[]): SafeHtml {
  return html`<ul>${items.map((item) => html`<li>${item}</li>`)}</ul>`;
}
