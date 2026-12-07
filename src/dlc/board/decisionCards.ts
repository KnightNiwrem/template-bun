import {
  isCheapToReverse,
  proposedOption,
  type ReconfirmationReason,
} from '../decisionStanding.ts';
import type { Context, Decision, DecisionOption } from '../records.ts';
import { reversalCostOfProposedAnswer } from './asks.ts';
import type { DecisionCard } from './boardModel.ts';
import { renderComparisonMatrix } from './decision/comparisonMatrix.ts';
import { renderHardeningTimeline } from './decision/hardeningTimeline.ts';
import { preferenceTag, renderOptionShowcase } from './decision/optionShowcase.ts';
import { renderRiskTable } from './decision/riskTable.ts';
import { html, type SafeHtml } from './safeHtml.ts';
import { optionKey } from './scales.ts';

const LEVEL_ORDER = ['low', 'medium', 'high'] as const;

/**
 * Renders the reasoning behind a decision the user is asked to answer or re-confirm, to be opened
 * from the decision's row in the list of asks, which already carries the question and what
 * undoing the answer costs. It leads with the recommendation and its main risk, shows what the
 * options look like, and ends with how to answer. Every risk and what the decision rests on are
 * one step further in.
 *
 * The depth follows the stakes. A choice that is costly or impossible to undo shows every
 * option's story and the comparison. One that is cheap to undo names the options in a line each,
 * shows the proposed option's story, and folds the rest away.
 *
 * @param workHeldUp titles of the pull requests that cannot start until this is answered
 */
export function renderDecisionCard(card: DecisionCard, workHeldUp: readonly string[]): SafeHtml {
  const { decision } = card;
  const isHardToUndo = !isCheapToReverse(reversalCostOfProposedAnswer(card));
  const matrix = renderComparisonMatrix(decision);
  const risks = renderRiskTable(decision);

  return html`
    <article class="decision decision--${card.lane}" id="${decision.id}">
      ${card.reconfirmationReasons.length > 0 && renderReconfirmationReasons(card)}
      ${renderRecommendation(card)}
      ${
        workHeldUp.length > 0 &&
        html`<p><strong>Until you answer, this cannot start:</strong> ${workHeldUp.join('; ')}</p>`
      }
      ${!isHardToUndo && renderOptionList(decision)}
      ${renderOptionShowcase(decision, isHardToUndo)}
      ${
        isHardToUndo
          ? matrix
          : html`
              <details class="fold">
                <summary>Compare the ${decision.options.length} options side by side</summary>
                ${matrix}
              </details>`
      }
      ${renderHardeningTimeline(card)}
      <details class="fold">
        <summary>${risks === false ? 'What this rests on' : 'Every risk, and what this rests on'}</summary>
        <div class="fold__body">
          ${risks}
          <ul class="facts">
            ${
              decision.mustAskBecause !== undefined &&
              html`<li>Asked of you although it is cheap to undo: ${decision.mustAskBecause}</li>`
            }
            ${card.restsOn.map(renderBasis)}
            <li>What this decision covers: ${decision.appliesTo}</li>
          </ul>
        </div>
      </details>
      ${renderReplyHint(decision)}
    </article>`;
}

function renderReconfirmationReasons(card: DecisionCard): SafeHtml {
  return html`
    <div class="reconfirm">
      <strong>This was decided earlier, and the ground under it has moved:</strong>
      <ul>
        ${card.reconfirmationReasons.map((reason) => html`<li>${describeMovedGround(reason)}</li>`)}
      </ul>
    </div>`;
}

/** A reason to re-confirm, worded for a reader who does not know the records by their IDs. */
function describeMovedGround(reason: ReconfirmationReason): SafeHtml {
  switch (reason.kind) {
    case 'review-date-passed':
      return html`It was due to be looked at again by ${reason.reviewBy}.`;
    case 'basis-invalidated':
      return html`It assumed this, which is no longer true: <s>${reason.context.statement}</s>`;
    case 'problem-invalidated':
      return html`The problem it serves is no longer held to be true.`;
  }
}

/**
 * What is proposed and why, with the worst thing that could come of it. For a decision whose
 * ground has moved this is either the choice in force, kept, or the option now advised instead.
 */
function renderRecommendation(card: DecisionCard): SafeHtml | false {
  const { decision } = card;
  const proposed = proposedOption(decision);
  if (proposed === undefined || decision.rationale === undefined) return false;
  const mainRisk = worstRiskOf(proposed);

  return html`
    <div class="recommendation">
      <p class="recommendation__lead">${describeProposalStanding(card, proposed)}</p>
      <p class="recommendation__choice">${optionKey(proposed.key)} ${proposed.name}</p>
      <p class="recommendation__why">
        ${decision.rationale}
        ${decision.confidence !== undefined && html`<span class="quiet">Confidence: ${decision.confidence}.</span>`}
      </p>
      ${
        mainRisk !== undefined &&
        html`
          <p class="recommendation__why">
            <strong>Main risk:</strong> ${mainRisk.risk}.
            ${mainRisk.mitigation !== undefined && `What would be done about it: ${mainRisk.mitigation}.`}
          </p>`
      }
    </div>`;
}

function describeProposalStanding(card: DecisionCard, proposed: DecisionOption): string {
  const { decision } = card;
  if (card.lane !== 'awaiting-reconfirmation') return 'Recommendation';
  if (proposed.key !== decision.chosen) return 'Now recommended instead';
  const decider = decision.decidedBy === 'agent' ? 'the agent' : 'you';
  return `Chosen by ${decider} on ${decision.decidedOn ?? 'an earlier date'}`;
}

/** The option's risk with the highest impact, and among those the most likely. */
function worstRiskOf(option: DecisionOption): DecisionOption['risks'][number] | undefined {
  const rank = (risk: DecisionOption['risks'][number]): number =>
    LEVEL_ORDER.indexOf(risk.impact) * LEVEL_ORDER.length + LEVEL_ORDER.indexOf(risk.likelihood);
  return [...option.risks].sort((left, right) => rank(right) - rank(left))[0];
}

/** Every option in a line, so the keys offered in the reply mean something without opening more. */
function renderOptionList(decision: Decision): SafeHtml {
  return html`
    <ul class="options">
      ${decision.options.map(
        (option) => html`
          <li data-option="${option.key}">
            ${optionKey(option.key)} <strong>${option.name}</strong>
            ${preferenceTag(decision, option)}
            <span>${option.summary}</span>
          </li>`,
      )}
    </ul>`;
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

/** How to answer: the proposed reply first, then the others, with "keep" for the choice in force. */
function renderReplyHint(decision: Decision): SafeHtml {
  const replyFor = (option: DecisionOption): string =>
    option.key === decision.chosen ? 'keep' : option.key;
  const proposed = proposedOption(decision) ?? decision.options[0];
  const otherReplies = decision.options.filter((option) => option !== proposed).map(replyFor);

  return html`
    <p class="reply">
      To answer, reply to the agent: <kbd>${decision.id} ${proposed === undefined ? '' : replyFor(proposed)}</kbd>
      ${otherReplies.length > 0 && `(or ${otherReplies.join(', ')})`}
    </p>`;
}
