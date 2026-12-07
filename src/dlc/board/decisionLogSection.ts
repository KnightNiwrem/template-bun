import { findOption } from '../decisionStanding.ts';
import type { Board, DecisionCard, DecisionLane } from './boardModel.ts';
import { html, type SafeHtml } from './safeHtml.ts';
import { recordId, reversalMeter } from './scales.ts';

const STANDING_LABEL: Partial<Record<DecisionLane, string>> = {
  'decided-by-agent': 'Tentative, by the agent',
  'decided-with-user': 'Tentative, by you',
  firm: 'Firm, by you',
  history: 'No longer in force',
};

/**
 * Decisions already made, as a table. Tentative rows have a dashed edge and say what would reopen
 * them, so a reader does not mistake a current default for a rule.
 */
export function renderDecisionLogSection(board: Board): SafeHtml | false {
  const settledCards = board.decisionCards.filter(
    (card) => STANDING_LABEL[card.lane] !== undefined,
  );
  if (settledCards.length === 0) return false;

  return html`
    <section class="section" id="decisions">
      <h2>Decisions so far</h2>
      <div class="scroll">
        <table class="grid-table log">
          <thead>
            <tr>
              <th>Decision</th>
              <th>Chosen</th>
              <th>To undo</th>
              <th>Standing</th>
              <th>Reopen when</th>
            </tr>
          </thead>
          <tbody>
            ${settledCards.map(renderLogRow)}
          </tbody>
        </table>
      </div>
      <p class="legend">
        <span class="legend__edge legend__edge--tentative"></span> tentative: a default anyone may
        challenge
        <span class="legend__edge legend__edge--firm"></span> firm: only you can lift it
      </p>
    </section>`;
}

function renderLogRow(card: DecisionCard): SafeHtml {
  const { decision } = card;
  const chosenOption = findOption(decision, decision.chosen);
  const reopenConditions = [
    ...decision.revisitWhen,
    ...(decision.reviewBy === undefined ? [] : [`Review by ${decision.reviewBy}`]),
    ...(decision.supersededBy === undefined ? [] : [`Replaced by ${decision.supersededBy}`]),
  ];

  return html`
    <tr class="log__row log__row--${card.lane}">
      <th scope="row">${recordId(decision.id)} ${decision.title}</th>
      <td>
        ${chosenOption !== undefined && html`<strong>${chosenOption.name}</strong>`}
        <small>${decision.rationale}</small>
      </td>
      <td>${reversalMeter(card.reversalCost)}</td>
      <td>
        ${STANDING_LABEL[card.lane]}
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
