import { findOption } from '../decisionStanding.ts';
import type { Board, DecisionCard, DecisionLane } from './boardModel.ts';
import { html, type SafeHtml } from './safeHtml.ts';
import { recordId, reversalMeter } from './scales.ts';

const STANDING_LABEL: Partial<Record<DecisionLane, string>> = {
  'decided-by-agent': 'Tentative, decided by the agent',
  'decided-with-user': 'Tentative, decided by you',
  firm: 'Firm, decided by you',
  history: 'No longer in force',
};

/**
 * Decisions already made. Tentative ones are drawn with dashed edges and list what would reopen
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
      <p class="quiet">
        Dashed edges are tentative: the current default, open to challenge when circumstances
        change. Solid edges are firm: only you can lift them.
      </p>
      <ul class="log">${settledCards.map(renderLogEntry)}</ul>
    </section>`;
}

function renderLogEntry(card: DecisionCard): SafeHtml {
  const { decision } = card;
  const chosenOption = findOption(decision, decision.chosen);

  return html`
    <li class="log__entry log__entry--${card.lane}">
      <header class="log__head">
        <h3>${recordId(decision.id)} ${decision.title}</h3>
        ${reversalMeter(card.reversalCost)}
      </header>
      <p>
        ${chosenOption !== undefined && html`<strong>${chosenOption.name}.</strong>`}
        ${decision.rationale}
      </p>
      <dl class="log__facts">
        ${logFact('Standing', [
          `${STANDING_LABEL[card.lane] ?? ''}${decision.decidedOn === undefined ? '' : ` on ${decision.decidedOn}`}`,
        ])}
        ${logFact('Covers', [decision.appliesTo])}
        ${logFact('Firm because', decision.firmBecause === undefined ? [] : [decision.firmBecause])}
        ${logFact('Reopen when', decision.revisitWhen)}
        ${logFact('Review by', decision.reviewBy === undefined ? [] : [decision.reviewBy])}
        ${logFact('Replaced by', decision.supersededBy === undefined ? [] : [decision.supersededBy])}
      </dl>
    </li>`;
}

function logFact(label: string, items: readonly string[]): SafeHtml | false {
  return items.length > 0 && html`<div><dt>${label}</dt><dd>${items.join('; ')}</dd></div>`;
}
