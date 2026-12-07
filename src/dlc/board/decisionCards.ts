import {
  isCheapToReverse,
  proposedOption,
  type ReconfirmationReason,
} from '../decisionStanding.ts';
import type { DecisionOption, Story } from '../records.ts';
import { reversalCostOfProposedAnswer } from './asks.ts';
import type { DecisionCard } from './boardModel.ts';
import { renderComparisonMatrix } from './decision/comparisonMatrix.ts';
import { renderFoundation } from './decision/foundation.ts';
import { renderHardeningTimeline } from './decision/hardeningTimeline.ts';
import { renderOptionExplorer } from './decision/optionExplorer.ts';
import { renderRiskGrid } from './decision/riskGrid.ts';
import { renderTradeoffProfile } from './decision/tradeoffProfile.ts';
import { html, type SafeHtml } from './safeHtml.ts';

/**
 * Renders the reasoning behind a decision the user is asked to answer or re-confirm, to be opened
 * from the decision's row in the list of asks, which already carries the question and what
 * undoing the answer costs. It is a set of pictures that follow one pick: an explorer to try
 * each option and see how things would go, the options' trade-offs as profiles, their risks on a
 * grid of likelihood against impact, when the choice hardens, and what it stands on.
 *
 * A decision whose ground has moved shows what it stands on first, with the part that gave way
 * drawn broken. A choice that is cheap to undo leaves the risks and the ground one step further
 * in.
 *
 * @param workHeldUp titles of the pull requests that cannot start until this is answered
 * @param problemPicture the story of today already drawn for the problem; a decision whose own
 *   story of today only repeats steps of it does not draw them again
 */
export function renderDecisionCard(
  card: DecisionCard,
  workHeldUp: readonly string[],
  problemPicture?: Story,
): SafeHtml {
  const { decision } = card;
  const isHardToUndo = !isCheapToReverse(reversalCostOfProposedAnswer(card));
  const groundHasMoved = card.reconfirmationReasons.length > 0;
  const repeatsProblemPicture =
    decision.today !== undefined &&
    problemPicture !== undefined &&
    decision.today.steps.every((step) =>
      problemPicture.steps.some((drawn) => drawn.id === step.id),
    );
  const foundation = renderFoundation(describeStanding(card), card.restsOn);
  const risks = renderRiskGrid(decision);

  return html`
    <article class="decision decision--${card.lane}" id="${decision.id}">
      ${groundHasMoved && renderMovedGround(card, foundation)}
      ${renderOptionExplorer(decision, !repeatsProblemPicture)}
      ${
        workHeldUp.length > 0 &&
        html`
          <p>
            <strong>
              ${
                card.lane === 'awaiting-reconfirmation'
                  ? 'Built on the current choice, so changing it means rework there:'
                  : 'Until you answer, this cannot start:'
              }
            </strong>
            ${workHeldUp.join('; ')}
          </p>`
      }
      ${renderTradeoffProfile(decision)}
      ${isHardToUndo && risks}
      ${renderHardeningTimeline(card)}
      <details class="fold">
        <summary>
          ${isHardToUndo ? 'What this stands on, and the comparison as a table' : 'The risks, what this stands on, and the comparison as a table'}
        </summary>
        <div class="fold__body">
          ${!isHardToUndo && risks}
          ${!groundHasMoved && foundation}
          ${renderComparisonMatrix(decision)}
          <ul class="facts">
            ${
              decision.mustAskBecause !== undefined &&
              html`<li>Asked of you although it is cheap to undo: ${decision.mustAskBecause}</li>`
            }
            <li>What this decision covers: ${decision.appliesTo}</li>
          </ul>
        </div>
      </details>
    </article>`;
}

/** What the pillars hold up: the recommendation, or the choice in force. */
function describeStanding(card: DecisionCard): string {
  const { decision } = card;
  const proposed: DecisionOption | undefined = proposedOption(decision);
  const current = decision.options.find((option) => option.key === decision.chosen);
  if (current !== undefined)
    return `The choice made on ${decision.decidedOn ?? 'an earlier date'}: ${current.name}`;
  return proposed === undefined ? decision.title : `The recommendation: ${proposed.name}`;
}

/** A reason to re-confirm in words, unless the drawing of what the decision stands on shows it. */
function describeReasonNotDrawn(reason: ReconfirmationReason): string[] {
  switch (reason.kind) {
    case 'review-date-passed':
      return [`It was due to be looked at again by ${reason.reviewBy}.`];
    case 'problem-invalidated':
      return ['The problem it serves is no longer held to be true.'];
    case 'basis-invalidated':
      return [];
  }
}

/** Why the decision is back: what it stood on, with what gave way, and any date that has passed. */
function renderMovedGround(card: DecisionCard, foundation: SafeHtml | false): SafeHtml {
  const otherReasons = card.reconfirmationReasons.flatMap(describeReasonNotDrawn);

  return html`
    <div class="reconfirm">
      <strong>This was decided earlier, and the ground under it has moved.</strong>
      ${otherReasons.map((reason) => html`<p>${reason}</p>`)}
      ${foundation}
    </div>`;
}
