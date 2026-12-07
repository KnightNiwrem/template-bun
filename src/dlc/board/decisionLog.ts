import { findOption } from '../decisionStanding.ts';
import { cardsInForce } from './asks.ts';
import type { Board, DecisionCard } from './boardModel.ts';
import { html, type SafeHtml } from './safeHtml.ts';
import { recordId, reversalMeter } from './scales.ts';

/**
 * Decisions already taken and still in force, folded under a line that says how many there are
 * and which of them the reader may overrule: one line each, then what was chosen and why, who
 * decided, and what would reopen it. Only a firm decision binds, and its edge is solid instead of
 * dashed.
 */
export function renderDecisionLog(board: Board): SafeHtml | false {
  const cards = cardsInForce(board);
  if (cards.length === 0) return false;
  const byAgentCount = cards.filter((card) => card.lane === 'decided-by-agent').length;

  return html`
    <details class="fold" id="decisions">
      <summary>
        ${cards.length} ${cards.length === 1 ? 'decision' : 'decisions'} already
        taken${byAgentCount > 0 && `, ${byAgentCount} by the agent for you to overrule`}
      </summary>
      <ul class="taken">${cards.map(renderTakenLine)}</ul>
      <details class="fold">
        <summary>Why each was chosen, and what would reopen it</summary>
        <div class="scroll">
          <table class="grid-table log">
            <thead>
              <tr>
                <th>Decision</th>
                <th>Chosen, and why</th>
                <th>Decided by</th>
                <th>Reopen when</th>
              </tr>
            </thead>
            <tbody>
              ${cards.map(renderLogRow)}
            </tbody>
          </table>
        </div>
      </details>
    </details>`;
}

/** One decision on one line: what was decided, what was chosen, and what undoing it would take. */
function renderTakenLine(card: DecisionCard): SafeHtml {
  const { decision } = card;
  const chosenOption = findOption(decision, decision.chosen);

  return html`
    <li class="taken__line taken__line--${card.lane}">
      <span class="taken__title">${decision.title}</span>
      <strong>${chosenOption?.name}</strong>
      ${reversalMeter(card.reversalCost)}
      <span class="taken__by">${decision.decidedBy === 'agent' ? 'the agent' : 'you'}${card.lane === 'firm' && ', firm'}</span>
    </li>`;
}

function renderLogRow(card: DecisionCard): SafeHtml {
  const { decision } = card;
  const chosenOption = findOption(decision, decision.chosen);
  const decider = decision.decidedBy === 'agent' ? 'The agent' : 'You';
  const reopenConditions = [
    ...decision.revisitWhen,
    ...(decision.reviewBy === undefined ? [] : [`Review by ${decision.reviewBy}`]),
  ];

  return html`
    <tr class="log__row log__row--${card.lane}">
      <th scope="row">${decision.title} <small>${recordId(decision.id)}</small></th>
      <td>
        ${chosenOption !== undefined && html`<strong>${chosenOption.name}</strong>`}
        <small>${decision.rationale}</small>
      </td>
      <td>
        ${decider}${card.lane === 'firm' && ', firm'}
        <small>${decision.decidedOn}</small>
        ${decision.firmBecause !== undefined && html`<small>${decision.firmBecause}</small>`}
      </td>
      <td>
        <ul>
          ${reopenConditions.map((condition) => html`<li>${condition}</li>`)}
        </ul>
      </td>
    </tr>`;
}
