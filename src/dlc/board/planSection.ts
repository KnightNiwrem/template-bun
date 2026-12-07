import type { Problem, Slice } from '../records.ts';
import { REVIEW_BUDGET } from '../reviewBudget.ts';
import type { Board, PlanStep } from './boardModel.ts';
import { html, type SafeHtml } from './safeHtml.ts';
import { levelScale } from './scales.ts';
import { renderSizeChart } from './sizeChart.ts';
import { listNextSteps } from './standing.ts';

const STATE_WORDS: Record<Slice['status'], string> = {
  planned: 'Planned',
  'in-progress': 'Being written',
  built: 'Written, not yet opened',
  'in-review': 'Open, waiting for your review',
  merged: 'Merged',
  dropped: 'Dropped',
};

/** Plans longer than this are summarised by part, with the full list folded underneath. */
const LONGEST_PLAN_LISTED_OPEN = 6;

/**
 * The plan: a headline saying where it stands, what happens next and who does it, the estimated
 * size of every pull request against the review budget, the work by part of the problem, the
 * pull requests in the order they merge with what each delivers, and a guide for reviewers.
 */
export function renderPlanSection(board: Board): SafeHtml | false {
  if (board.plan.length === 0) return false;
  const nextSteps = listNextSteps(board);
  const isLong = board.plan.length > LONGEST_PLAN_LISTED_OPEN;

  return html`
    <section class="section" id="plan">
      <h2>Plan</h2>
      <h3 class="headline">${headlineFor(board)}</h3>
      ${
        nextSteps.length > 0 &&
        html`
          <ol class="next-steps">
            ${nextSteps.map((step) => html`<li>${step}</li>`)}
          </ol>`
      }
      <div class="panel">${renderSizeChart(board)}</div>
      ${board.plan.map(renderHardeningCheckpoint)}
      ${isLong && board.subProblems.length > 0 && renderWorkByPart(board)}
      <details class="fold" ${isLong ? '' : 'open'}>
        <summary>The ${board.plan.length} pull requests in merge order, and what each delivers</summary>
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
        <summary>For reviewers: where to look in each pull request, and the proof it works</summary>
        <div class="scroll">
          <table class="grid-table">
            <thead>
              <tr>
                <th>Pull request</th>
                <th>Look closely at</th>
                <th>Safe to skim</th>
                <th>Proof</th>
              </tr>
            </thead>
            <tbody>
              ${board.plan.map(renderReviewRow)}
            </tbody>
          </table>
        </div>
      </details>
    </section>`;
}

function isWaiting(step: PlanStep): boolean {
  return step.blockedByDecisionIds.length > 0;
}

function headlineFor(board: Board): string {
  const countIn = (state: Slice['status']): number =>
    board.plan.filter((step) => step.slice.status === state && !isWaiting(step)).length;
  const described = (
    [
      [countIn('merged'), 'merged'],
      [countIn('in-review'), 'open for your review'],
      [countIn('built'), 'written and not yet opened'],
      [countIn('in-progress'), 'being written'],
      [countIn('planned'), 'planned'],
      [board.plan.filter(isWaiting).length, 'waiting for your answer'],
    ] as const
  )
    .filter(([count]) => count > 0)
    .map(([count, words]) => `${count} ${words}`);

  const total = board.plan.length;
  const overCount = board.plan.filter((step) => step.reviewLoad !== 'within-budget').length;
  const limit = REVIEW_BUDGET.yellowFlagAboveLines;
  const sizes =
    overCount === 0
      ? `Each is estimated at ${limit} lines or fewer.`
      : `${overCount} ${overCount === 1 ? 'is' : 'are'} estimated above ${limit} lines.`;
  return `${total} pull ${total === 1 ? 'request' : 'requests'}: ${described.join(', ')}. ${sizes}`;
}

function renderHardeningCheckpoint(step: PlanStep, index: number): SafeHtml | false {
  if (step.hardeningDecisions.length === 0 || step.slice.status === 'merged') return false;

  return html`
    <p class="checkpoint">
      <strong>Last cheap moment to change your mind is before pull request ${index + 1} merges:</strong>
      ${step.hardeningDecisions.map((decision) => html`<span>${decision.title}</span>`)}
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

  return html`
    <tr class="plan-row plan-row--${slice.status} ${isWaiting(step) ? 'is-waiting' : ''}">
      <td><span class="order">${index + 1}</span></td>
      <th scope="row">
        ${slice.title}
        <small>${slice.outcome}</small>
      </th>
      <td class="lines lines--${step.reviewLoad}">${slice.estimatedLines}</td>
      <td>${levelScale('', slice.risk)}</td>
      <td>
        ${isWaiting(step) ? 'Waits for your answer' : STATE_WORDS[slice.status]}
        ${slice.pullRequest !== undefined && html`<small>${slice.pullRequest}</small>`}
      </td>
    </tr>`;
}

function renderReviewRow(step: PlanStep, index: number): SafeHtml {
  const { slice } = step;
  return html`
    <tr>
      <th scope="row"><span class="order">${index + 1}</span> ${slice.title}</th>
      <td>${renderCellList(slice.reviewFocus)}</td>
      <td>${renderCellList(slice.skimSafe)}</td>
      <td>${renderCellList(slice.proof)}</td>
    </tr>`;
}

function renderCellList(items: readonly string[]): SafeHtml {
  return html`<ul>${items.map((item) => html`<li>${item}</li>`)}</ul>`;
}
