import type { Problem, Slice } from '../records.ts';
import type { Board, PlanStep } from './boardModel.ts';
import { renderReviewGuide } from './reviewGuide.ts';
import { html, type SafeHtml } from './safeHtml.ts';
import { renderSizeChart } from './sizeChart.ts';
import { isWaitingForAnAnswer, listNextSteps } from './standing.ts';

const STATE_WORDS: Record<Slice['status'], string> = {
  planned: 'Planned',
  'in-progress': 'Being written',
  built: 'Written, not yet opened',
  'in-review': 'Open, waiting for your review',
  merged: 'Merged',
  dropped: 'Dropped',
};

/** Plans longer than this are also summarised by the part of the problem each step serves. */
const LONGEST_PLAN_WITHOUT_SUMMARY = 6;

/**
 * The plan: what happens next and who does it, then every pull request drawn against the review
 * budget with the state it is in, and the last cheap moment to change a decision. The pull
 * requests in the order they merge and a guide for reviewers open from underneath.
 */
export function renderPlanSection(board: Board): SafeHtml | false {
  if (board.plan.length === 0) return false;
  const nextSteps = listNextSteps(board);
  const isLong = board.plan.length > LONGEST_PLAN_WITHOUT_SUMMARY;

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
      <details class="fold">
        <summary>Each pull request, and what it delivers</summary>
        ${isLong && board.subProblems.length > 0 && renderWorkByPart(board)}
        <div class="scroll">
          <table class="grid-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Pull request and what it delivers</th>
                <th>Estimated lines</th>
                <th>Risk of getting it wrong</th>
                <th>State</th>
              </tr>
            </thead>
            <tbody>
              ${board.plan.map(renderPlanRow)}
            </tbody>
          </table>
        </div>
      </details>
      <details class="fold">
        <summary>For reviewers: where to look, and the proof it works</summary>
        ${renderReviewGuide(board, board.plan)}
      </details>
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

/** The work grouped by the part of the problem it serves, so a long plan reads as a few lines. */
function renderWorkByPart(board: Board): SafeHtml {
  const problems: Problem[] = [...board.subProblems, board.problem];
  const groups = problems
    .map((problem) => ({
      problem,
      steps: board.plan.filter((step) => step.slice.problem === problem.id),
    }))
    .filter((group) => group.steps.length > 0);

  return html`
    <div class="scroll">
      <table class="grid-table">
        <thead>
          <tr>
            <th>Part of the problem</th>
            <th>Pull requests</th>
            <th>Estimated lines</th>
            <th>What they deliver</th>
          </tr>
        </thead>
        <tbody>
          ${groups.map(
            ({ problem, steps }) => html`
              <tr>
                <th scope="row">${problem.title}</th>
                <td class="lines">${steps.length}</td>
                <td class="lines">
                  ${steps
                    .reduce((total, step) => total + step.slice.estimatedLines, 0)
                    .toLocaleString('en-US')}
                </td>
                <td>${steps.map((step) => step.slice.title).join('; ')}</td>
              </tr>`,
          )}
        </tbody>
      </table>
    </div>`;
}

function renderPlanRow(step: PlanStep, index: number): SafeHtml {
  const { slice } = step;
  const isWaiting = isWaitingForAnAnswer(step);

  return html`
    <tr class="plan-row plan-row--${slice.status} ${isWaiting ? 'is-waiting' : ''}">
      <td class="lines">${index + 1}</td>
      <th scope="row">
        ${slice.title}
        <small>${slice.outcome}</small>
      </th>
      <td class="lines lines--${step.reviewLoad}">${slice.estimatedLines}</td>
      <td>${slice.risk}</td>
      <td>
        ${isWaiting ? 'Waits for your answer' : STATE_WORDS[slice.status]}
        ${slice.pullRequest !== undefined && html`<small>${slice.pullRequest}</small>`}
      </td>
    </tr>`;
}
