import { REVIEW_BUDGET, type ReviewLoad } from '../reviewBudget.ts';
import type { Board, PlanStep } from './boardModel.ts';
import { html, type SafeHtml } from './safeHtml.ts';
import { levelScale, recordId } from './scales.ts';

/** The size bar runs a little past the red flag so that oversized slices visibly overshoot it. */
const SIZE_BAR_FULL_LINES = 1200;

const REVIEW_LOAD_NOTE: Record<ReviewLoad, string> = {
  'within-budget': '',
  'yellow-flag': 'Yellow flag: hard to review well',
  'red-flag': 'Red flag: too large for a human review',
};

/** The slice plan as a ladder of pull requests, each drawn against the review budget. */
export function renderPlanSection(board: Board): SafeHtml | false {
  if (board.plan.length === 0) return false;

  return html`
    <section class="section" id="plan">
      <h2>Plan</h2>
      <p class="quiet">
        Each slice is one pull request sized for a human review: a yellow flag above
        ${REVIEW_BUDGET.yellowFlagAboveLines} authored lines, a red flag above
        ${REVIEW_BUDGET.redFlagAboveLines}.
      </p>
      <ol class="plan">
        ${board.plan.map((step) => [renderHardeningCheckpoint(step), renderSlice(step)])}
      </ol>
    </section>`;
}

function renderHardeningCheckpoint(step: PlanStep): SafeHtml | false {
  if (step.hardeningDecisions.length === 0 || step.slice.status === 'merged') return false;

  return html`
    <li class="checkpoint">
      <strong>Last cheap moment to change these.</strong>
      Once ${step.slice.id} merges they get harder to undo:
      <ul>
        ${step.hardeningDecisions.map(
          (decision) => html`
            <li>${recordId(decision.id)} ${decision.title}: ${decision.hardensWhen}</li>`,
        )}
      </ul>
    </li>`;
}

function renderSlice(step: PlanStep): SafeHtml {
  const { slice } = step;
  const fillPercent = Math.min(100, (slice.estimatedLines / SIZE_BAR_FULL_LINES) * 100);
  const markPercent = (lines: number): number => (lines / SIZE_BAR_FULL_LINES) * 100;

  return html`
    <li class="slice slice--${slice.status}">
      <header class="slice__head">
        <h3>${recordId(slice.id)} ${slice.title}</h3>
        <span class="status status--${slice.status}">${slice.status}</span>
        ${levelScale('Risk', slice.risk)}
      </header>
      <p>${slice.outcome}</p>
      <div class="size size--${step.reviewLoad}">
        <div class="size__track" aria-hidden="true">
          <div class="size__fill" style="width: ${fillPercent}%"></div>
          <i style="left: ${markPercent(REVIEW_BUDGET.yellowFlagAboveLines)}%"></i>
          <i style="left: ${markPercent(REVIEW_BUDGET.redFlagAboveLines)}%"></i>
        </div>
        <span class="size__lines">${slice.estimatedLines} lines</span>
        <span class="size__note">${REVIEW_LOAD_NOTE[step.reviewLoad]}</span>
      </div>
      <dl class="slice__facts">
        ${sliceFact('Waits for your answer on', step.blockedByDecisionIds)}
        ${sliceFact('After', slice.dependsOn)}
        ${sliceFact('Look closely at', slice.reviewFocus)}
        ${sliceFact('Safe to skim', slice.skimSafe)}
        ${sliceFact('Proof', slice.proof)}
        ${sliceFact('Pull request', slice.pullRequest === undefined ? [] : [slice.pullRequest])}
      </dl>
    </li>`;
}

function sliceFact(label: string, items: readonly string[]): SafeHtml | false {
  return (
    items.length > 0 &&
    html`
      <div>
        <dt>${label}</dt>
        <dd><ul>${items.map((item) => html`<li>${item}</li>`)}</ul></dd>
      </div>`
  );
}
