import type { Context, Decision } from '../records.ts';
import type { DecisionCard } from './boardModel.ts';
import { renderComparisonMatrix } from './decision/comparisonMatrix.ts';
import { renderHardeningTimeline } from './decision/hardeningTimeline.ts';
import { renderOptionShowcase } from './decision/optionShowcase.ts';
import { renderRiskGrid } from './decision/riskGrid.ts';
import { html, type SafeHtml } from './safeHtml.ts';
import { levelScale, recordId, reversalMeter } from './scales.ts';

/**
 * Renders a decision the user is asked to answer or re-confirm. The card shows before it tells:
 * what each option looks like, how the options compare on the same criteria, where their risks
 * sit, and when the choice hardens. Words are kept to the question, labels, and one line of
 * recommendation.
 */
export function renderDecisionCard(card: DecisionCard): SafeHtml {
  const { decision } = card;
  const isReconfirmation = card.lane === 'awaiting-reconfirmation';

  return html`
    <article class="decision decision--${card.lane}" id="${decision.id}">
      <header class="decision__head">
        <h3>${recordId(decision.id)} ${decision.title}</h3>
        ${reversalMeter(card.reversalCost)}
      </header>
      <p class="decision__question">${decision.question}</p>
      ${isReconfirmation && renderReconfirmationReasons(card)}
      ${renderOptionShowcase(decision)}
      <div class="decision__compare">
        ${renderComparisonMatrix(decision)}
        ${renderRiskGrid(decision)}
      </div>
      ${renderHardeningTimeline(card)}
      ${renderRecommendation(decision, isReconfirmation)}
      <footer class="decision__foot">
        <ul class="facts">
          ${card.waitingSliceIds.length > 0 && html`<li>Holds up ${card.waitingSliceIds.join(', ')}</li>`}
          ${card.restsOn.map(renderBasis)}
        </ul>
        <details class="fine-print">
          <summary>Scope</summary>
          <p>${decision.appliesTo}</p>
          ${
            decision.mustAskBecause !== undefined &&
            html`<p>Asked although cheap to change: ${decision.mustAskBecause}</p>`
          }
        </details>
        ${renderReplyHint(decision, isReconfirmation)}
      </footer>
    </article>`;
}

function renderReconfirmationReasons(card: DecisionCard): SafeHtml {
  return html`
    <div class="reconfirm">
      <strong>The ground under this decision has moved:</strong>
      <ul>
        ${card.reconfirmationReasons.map((reason) => html`<li>${reason}</li>`)}
      </ul>
    </div>`;
}

function renderRecommendation(decision: Decision, isReconfirmation: boolean): SafeHtml | false {
  if (decision.rationale === undefined) return false;
  const decider = decision.decidedBy === 'agent' ? 'the agent' : 'you';
  const lead = isReconfirmation
    ? `Chosen ${decision.chosen ?? ''} on ${decision.decidedOn ?? ''} by ${decider}.`
    : `Recommendation: ${decision.recommended ?? ''}.`;

  return html`
    <p class="recommendation">
      <strong>${lead}</strong> ${decision.rationale}
      ${decision.confidence !== undefined && levelScale('Confidence', decision.confidence)}
    </p>`;
}

/** A context record the decision rests on; one that is no longer true is spelled out. */
function renderBasis(context: Context): SafeHtml {
  const isInvalidated = context.status === 'invalidated';
  return html`
    <li class="basis basis--${context.status}" title="${context.statement}">
      Rests on ${recordId(context.id)} <span class="kind">${context.kind}</span>
      ${isInvalidated && html`<s>${context.statement}</s> <span class="tag tag--alert">No longer true</span>`}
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
      Reply <kbd>${decision.id} ${firstReply}</kbd>
      ${otherReplies.length > 0 && `(or ${otherReplies.join(', ')})`}
    </p>`;
}
