import { findOption, isCheapToReverse } from '../decisionStanding.ts';
import type { Context, Decision } from '../records.ts';
import type { DecisionCard } from './boardModel.ts';
import { renderComparisonMatrix } from './decision/comparisonMatrix.ts';
import { renderHardeningTimeline } from './decision/hardeningTimeline.ts';
import { renderOptionShowcase } from './decision/optionShowcase.ts';
import { renderRiskTable } from './decision/riskTable.ts';
import { html, type SafeHtml } from './safeHtml.ts';
import { levelScale, optionKey, recordId, reversalMeter } from './scales.ts';

/**
 * Renders a decision the user is asked to answer or re-confirm. It leads with the recommendation
 * and its reason, then shows why: what each option looks like, how the options compare on the
 * same criteria, what could go wrong, and when the choice hardens.
 *
 * The depth follows the stakes. A choice that is costly or impossible to undo shows every
 * option's story; one that is cheap to undo opens only the preferred option's story.
 *
 * @param workHeldUp titles of the pull requests that cannot start until this is answered
 */
export function renderDecisionCard(card: DecisionCard, workHeldUp: readonly string[]): SafeHtml {
  const { decision } = card;
  const isReconfirmation = card.lane === 'awaiting-reconfirmation';
  const isHardToUndo = !isCheapToReverse(card.reversalCost);

  return html`
    <article class="decision decision--${card.lane}" id="${decision.id}">
      <header class="decision__head">
        <h3>${decision.question}</h3>
        ${reversalMeter(card.reversalCost)}
      </header>
      ${isReconfirmation && renderReconfirmationReasons(card)}
      ${renderRecommendation(decision, isReconfirmation)}
      ${renderOptionShowcase(decision, isHardToUndo)}
      ${renderComparisonMatrix(decision)}
      ${renderRiskTable(decision)}
      ${renderHardeningTimeline(card)}
      <footer class="decision__foot">
        <ul class="facts">
          ${workHeldUp.length > 0 && html`<li>Holds up: ${workHeldUp.join('; ')}</li>`}
          ${card.restsOn.map(renderBasis)}
          <li>Covers: ${decision.appliesTo}</li>
        </ul>
        ${renderReplyHint(decision, isReconfirmation)}
      </footer>
    </article>`;
}

function renderReconfirmationReasons(card: DecisionCard): SafeHtml {
  return html`
    <div class="reconfirm">
      <strong>This was decided earlier, and the ground under it has moved:</strong>
      <ul>
        ${card.reconfirmationReasons.map((reason) => html`<li>${reason}</li>`)}
      </ul>
    </div>`;
}

/** The recommendation, or for a re-confirmation the current choice, with the reason for it. */
function renderRecommendation(decision: Decision, isReconfirmation: boolean): SafeHtml | false {
  const preferred = findOption(decision, isReconfirmation ? decision.chosen : decision.recommended);
  if (preferred === undefined || decision.rationale === undefined) return false;
  const decider = decision.decidedBy === 'agent' ? 'the agent' : 'you';
  const lead = isReconfirmation
    ? `Chosen by ${decider} on ${decision.decidedOn ?? 'an earlier date'}`
    : 'Recommendation';

  return html`
    <div class="recommendation">
      <p class="recommendation__lead">${lead}</p>
      <p class="recommendation__choice">${optionKey(preferred.key)} ${preferred.name}</p>
      <p class="recommendation__why">
        ${decision.rationale}
        ${decision.confidence !== undefined && levelScale('Confidence', decision.confidence)}
      </p>
    </div>`;
}

/** A context record the decision rests on; one that is no longer true is spelled out. */
function renderBasis(context: Context): SafeHtml {
  const isInvalidated = context.status === 'invalidated';
  return html`
    <li class="basis basis--${context.status}">
      Rests on the ${context.kind} that
      ${isInvalidated ? html`<s>${context.statement}</s>` : context.statement}
      ${recordId(context.id)}
      ${isInvalidated && html`<span class="tag tag--alert">No longer true</span>`}
    </li>`;
}

function renderReplyHint(decision: Decision, isReconfirmation: boolean): SafeHtml {
  const optionKeys = decision.options.map((option) => option.key);
  const preferred = decision.recommended ?? optionKeys[0] ?? 'a';
  const [firstReply = preferred, ...otherReplies] = isReconfirmation
    ? ['keep', ...optionKeys.filter((key) => key !== decision.chosen)]
    : [preferred, ...optionKeys.filter((key) => key !== preferred)];

  return html`
    <p class="reply">
      To answer, reply in the chat: <kbd>${decision.id} ${firstReply}</kbd>
      ${otherReplies.length > 0 && `(or ${otherReplies.join(', ')})`}
    </p>`;
}
