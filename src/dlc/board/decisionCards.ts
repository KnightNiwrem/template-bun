import { findOption, isCheapToReverse } from '../decisionStanding.ts';
import type { Context, Decision } from '../records.ts';
import type { DecisionCard } from './boardModel.ts';
import { renderComparisonMatrix } from './decision/comparisonMatrix.ts';
import { renderHardeningTimeline } from './decision/hardeningTimeline.ts';
import { renderOptionShowcase } from './decision/optionShowcase.ts';
import { renderRiskTable } from './decision/riskTable.ts';
import { html, type SafeHtml } from './safeHtml.ts';
import { levelScale, optionKey, reversalMeter } from './scales.ts';

/**
 * Renders a decision the user is asked to answer or re-confirm. It leads with the recommendation
 * and its reason, then shows why: what each option looks like, how the options compare on the
 * same criteria, what could go wrong, and when the choice hardens.
 *
 * The depth follows the stakes. A choice that is costly or impossible to undo shows every
 * option's story and the full comparison. One that is cheap to undo shows the preferred option's
 * story and folds the rest away.
 *
 * @param workHeldUp titles of the pull requests that cannot start until this is answered
 */
export function renderDecisionCard(card: DecisionCard, workHeldUp: readonly string[]): SafeHtml {
  const { decision } = card;
  const isReconfirmation = card.lane === 'awaiting-reconfirmation';
  const isHardToUndo = !isCheapToReverse(card.reversalCost);

  const comparison = html`
    ${renderComparisonMatrix(decision)}
    ${renderRiskTable(decision)}
    ${renderHardeningTimeline(card)}`;

  return html`
    <article class="decision decision--${card.lane}" id="${decision.id}">
      <header class="decision__head">
        <h3>${decision.title}</h3>
        ${reversalMeter(card.reversalCost)}
      </header>
      <p class="decision__question">${decision.question}</p>
      ${isReconfirmation && renderReconfirmationReasons(card)}
      ${renderRecommendation(decision, isReconfirmation)}
      ${renderOptionShowcase(decision, isHardToUndo)}
      ${
        isHardToUndo
          ? comparison
          : html`
              <details class="fold">
                <summary>Compare all ${decision.options.length} options, and their risks</summary>
                <div class="fold__body">${comparison}</div>
              </details>`
      }
      <footer class="decision__foot">
        <ul class="facts">
          ${
            decision.mustAskBecause !== undefined &&
            html`<li>Asked of you although it is cheap to undo: ${decision.mustAskBecause}</li>`
          }
          ${workHeldUp.length > 0 && html`<li>Until you answer, this cannot start: ${workHeldUp.join('; ')}</li>`}
          ${card.restsOn.map(renderBasis)}
          <li>What this decision covers: ${decision.appliesTo}</li>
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

/** A context record the decision rests on; one that is no longer true is struck through. */
function renderBasis(context: Context): SafeHtml {
  const isInvalidated = context.status === 'invalidated';
  return html`
    <li class="basis basis--${context.status}">
      Rests on this ${context.kind}:
      ${isInvalidated ? html`<s>${context.statement}</s>` : context.statement}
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
