import { REVERSAL_COSTS, type ReversalCost } from '../records.ts';
import type { Board, DecisionCard, DecisionLane } from './boardModel.ts';
import { renderDecisionCard } from './decisionCards.ts';
import { html, type SafeHtml } from './safeHtml.ts';
import { REVERSAL_COST_MEANING, recordId, reversalMeter } from './scales.ts';

const LANES_NEEDING_THE_USER: readonly DecisionLane[] = [
  'awaiting-answer',
  'awaiting-reconfirmation',
];

/** Cards for the decisions the user is asked to act on, most demanding first. */
export function cardsNeedingTheUser(board: Board): DecisionCard[] {
  return board.decisionCards.filter((card) => LANES_NEEDING_THE_USER.includes(card.lane));
}

/**
 * The top of the board: everything waiting on the user. A map places every live decision by how
 * hard it is to undo, then each item needing an answer follows in priority order.
 */
export function renderNeedsYouSection(board: Board): SafeHtml {
  const cards = cardsNeedingTheUser(board);
  const isProblemUnconfirmed = board.problem.status === 'draft';
  const nothingWaits =
    cards.length === 0 && board.openQuestions.length === 0 && !isProblemUnconfirmed;

  return html`
    <section class="section" id="needs-you">
      <h2>Needs you</h2>
      ${nothingWaits && html`<p class="quiet">Nothing is waiting on you.</p>`}
      ${renderReversalMap(board)}
      ${isProblemUnconfirmed && renderProblemConfirmation(board)}
      ${board.openQuestions.length > 0 && renderOpenQuestions(board)}
      ${cards.map(renderDecisionCard)}
    </section>`;
}

/** Costliest first, so the eye lands on what cannot be undone. */
const MAP_COLUMNS: readonly ReversalCost[] = [...REVERSAL_COSTS].reverse();

const LANE_LABEL: Record<Exclude<DecisionLane, 'history'>, string> = {
  'awaiting-answer': 'Needs your answer',
  'awaiting-reconfirmation': 'Needs re-confirmation',
  'decided-by-agent': 'Decided by the agent',
  'decided-with-user': 'Decided with you',
  firm: 'Firm',
};

function renderReversalMap(board: Board): SafeHtml | false {
  const liveCards = board.decisionCards.filter((card) => card.lane !== 'history');
  if (liveCards.length === 0) return false;

  return html`
    <div class="map" role="group" aria-label="Decisions by how hard they are to undo">
      ${MAP_COLUMNS.map(
        (cost) => html`
          <div class="map__column map__column--${cost}">
            <div class="map__head">
              ${reversalMeter(cost)}
              <p>${REVERSAL_COST_MEANING[cost]}</p>
            </div>
            <ul class="map__chips">
              ${liveCards.filter((card) => card.reversalCost === cost).map(renderMapChip)}
            </ul>
          </div>`,
      )}
      <p class="map__rule map__rule--user">Only you decide these. Work that relies on them waits.</p>
      <p class="map__rule map__rule--agent">
        The agent decides these, records why, and tells you. Overrule any of them at any time.
      </p>
    </div>`;
}

function renderMapChip(card: DecisionCard): SafeHtml {
  if (card.lane === 'history') return html``;
  const isLinked = LANES_NEEDING_THE_USER.includes(card.lane);
  const label = html`${recordId(card.decision.id)} ${card.decision.title}
    <span class="chip__lane">${LANE_LABEL[card.lane]}</span>`;

  return html`
    <li class="chip chip--${card.lane}">
      ${isLinked ? html`<a href="#${card.decision.id}">${label}</a>` : label}
    </li>`;
}

function renderProblemConfirmation(board: Board): SafeHtml {
  return html`
    <article class="decision decision--awaiting-answer">
      <header class="decision__head">
        <h3>${recordId(board.problem.id)} Is this the right problem?</h3>
      </header>
      <p class="decision__question">${board.problem.statement}</p>
      <p class="reply">
        To answer, reply <kbd>${board.problem.id} yes</kbd>, or correct the statement.
      </p>
    </article>`;
}

function renderOpenQuestions(board: Board): SafeHtml {
  return html`
    <article class="decision decision--awaiting-answer">
      <header class="decision__head"><h3>Questions only you can answer</h3></header>
      <ul class="questions">
        ${board.openQuestions.map(
          (question) => html`<li>${recordId(question.id)} ${question.statement}</li>`,
        )}
      </ul>
      <p class="reply">To answer, reply with the ID and what you know.</p>
    </article>`;
}
