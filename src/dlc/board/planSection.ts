import type { Slice } from '../records.ts';
import type { Board, PlanStep } from './boardModel.ts';
import { html, type SafeHtml } from './safeHtml.ts';
import { levelScale, recordId } from './scales.ts';
import { renderSizeChart } from './sizeChart.ts';
import { listNextSteps } from './standing.ts';

const STATE_WORDS: Record<Slice['status'], string> = {
  planned: 'Planned',
  'in-progress': 'In progress',
  'in-review': 'Ready for your review',
  merged: 'Merged',
  dropped: 'Dropped',
};

/**
 * The plan: a headline saying where it stands, what happens next and who does it, the size of
 * every pull request against the review budget, the pull requests in the order they merge with
 * what each delivers, and a guide for reviewers folded underneath.
 */
export function renderPlanSection(board: Board): SafeHtml | false {
  if (board.plan.length === 0) return false;
  const nextSteps = listNextSteps(board);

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
      <div class="scroll">
        <table class="grid-table">
          <thead>
            <tr>
              <th>Order</th>
              <th>Pull request and what it delivers</th>
              <th>Lines</th>
              <th>Risk</th>
              <th>State</th>
            </tr>
          </thead>
          <tbody>
            ${board.plan.map(renderPlanRow)}
          </tbody>
        </table>
      </div>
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

function headlineFor(board: Board): string {
  const count = (matches: (step: PlanStep) => boolean): number => board.plan.filter(matches).length;
  const isWaiting = (step: PlanStep): boolean => step.blockedByDecisionIds.length > 0;
  const inState = (state: Slice['status']) => (step: PlanStep) =>
    step.slice.status === state && !isWaiting(step);

  const parts = [
    [count(inState('merged')), 'merged'],
    [count(inState('in-review')), 'ready for your review'],
    [count(inState('in-progress')), 'in progress'],
    [count(inState('planned')), 'planned'],
    [count(isWaiting), 'waiting for your answer'],
  ] as const;
  const described = parts.filter(([n]) => n > 0).map(([n, words]) => `${n} ${words}`);
  const total = board.plan.length;
  return `${total} pull ${total === 1 ? 'request' : 'requests'}: ${described.join(', ')}.`;
}

function renderHardeningCheckpoint(step: PlanStep, index: number): SafeHtml | false {
  if (step.hardeningDecisions.length === 0 || step.slice.status === 'merged') return false;

  return html`
    <p class="checkpoint">
      <strong>Last cheap moment to change your mind is before pull request ${index + 1} merges:</strong>
      ${step.hardeningDecisions.map((decision) => html`<span>${decision.title}</span>`)}
    </p>`;
}

function renderPlanRow(step: PlanStep, index: number): SafeHtml {
  const { slice } = step;
  const isWaiting = step.blockedByDecisionIds.length > 0;

  return html`
    <tr class="plan-row plan-row--${slice.status} ${isWaiting ? 'is-waiting' : ''}">
      <td><span class="order">${index + 1}</span></td>
      <th scope="row">
        ${slice.title}
        <small>${slice.outcome}</small>
      </th>
      <td class="lines lines--${step.reviewLoad}">${slice.estimatedLines}</td>
      <td>${levelScale('', slice.risk)}</td>
      <td>
        ${isWaiting ? 'Waits for your answer' : STATE_WORDS[slice.status]}
        ${slice.pullRequest !== undefined && html`<small>${slice.pullRequest}</small>`}
      </td>
    </tr>`;
}

function renderReviewRow(step: PlanStep, index: number): SafeHtml {
  const { slice } = step;
  return html`
    <tr>
      <th scope="row">
        <span class="order">${index + 1}</span> ${slice.title}
        <small>${recordId(slice.id)}</small>
      </th>
      <td>${renderCellList(slice.reviewFocus)}</td>
      <td>${renderCellList(slice.skimSafe)}</td>
      <td>${renderCellList(slice.proof)}</td>
    </tr>`;
}

function renderCellList(items: readonly string[]): SafeHtml {
  return html`<ul>${items.map((item) => html`<li>${item}</li>`)}</ul>`;
}
