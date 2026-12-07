import type { Problem, Slice } from '../records.ts';
import type { Board, PlanStep } from './boardModel.ts';
import { html, type SafeHtml } from './safeHtml.ts';
import { isWaitingForAnAnswer } from './standing.ts';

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
 * The pull requests one by one in the order they merge: what each delivers, its estimated size,
 * the risk of getting it wrong, and its state. A long plan is first summed up by the part of the
 * problem each pull request serves.
 */
export function renderPullRequestList(board: Board): SafeHtml {
  const isLong = board.plan.length > LONGEST_PLAN_WITHOUT_SUMMARY;

  return html`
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
    </div>`;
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
