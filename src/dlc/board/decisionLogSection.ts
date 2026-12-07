import { findOption } from '../decisionStanding.ts';
import { cardsInForce } from './asks.ts';
import type { Board, DecisionCard } from './boardModel.ts';
import { html, type SafeHtml } from './safeHtml.ts';
import { recordId, reversalMeter } from './scales.ts';

/** More decisions than this are folded away, so a long list does not crowd out the asks. */
const MOST_LINES_SHOWN_OPEN = 4;

/**
 * Decisions already taken and still in force, as a table: what was chosen and why, what undoing
 * it would take, who decided, and what would reopen it. A decision the agent took can be
 * overruled; only a firm one binds, and its edge is solid instead of dashed.
 */
export function renderDecisionLogSection(board: Board): SafeHtml | false {
  const cards = cardsInForce(board);
  if (cards.length === 0) return false;
  const byAgentCount = cards.filter((card) => card.lane === 'decided-by-agent').length;
  const firmCount = cards.filter((card) => card.lane === 'firm').length;

  return html`
    <section class="section" id="decisions">
      <h2>Decided so far</h2>
      <h3 class="headline">
        ${cards.length} ${cards.length === 1 ? 'decision is' : 'decisions are'} in force.
        ${byAgentCount === 1 && 'The agent took 1 that is easy to undo; overrule it if you disagree.'}
        ${byAgentCount > 1 && `The agent took ${byAgentCount} that are easy to undo; overrule any of them.`}
        ${firmCount > 0 && `${firmCount} ${firmCount === 1 ? 'is' : 'are'} firm and only you can lift ${firmCount === 1 ? 'it' : 'them'}.`}
      </h3>
      ${
        cards.length <= MOST_LINES_SHOWN_OPEN
          ? html`<ul class="taken">${cards.map(renderTakenLine)}</ul>`
          : html`
              <details class="fold">
                <summary>The ${cards.length} decisions, one line each</summary>
                <ul class="taken">${cards.map(renderTakenLine)}</ul>
              </details>`
      }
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
    </section>`;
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
