import { isCheapToReverse } from '../decisionStanding.ts';
import { type Ask, listAsks, workHeldUpBy } from './asks.ts';
import type { Board, DecisionCard } from './boardModel.ts';
import { renderDecisionCard } from './decisionCards.ts';
import { html, type SafeHtml } from './safeHtml.ts';
import { reversalMeter } from './scales.ts';

/**
 * What is needed from the reader: a headline that says how many things and how weighty they are,
 * one numbered row per ask with the recommendation and what waits on it, and then each decision
 * in the depth its stakes deserve.
 */
export function renderAsksSection(board: Board): SafeHtml {
  const asks = listAsks(board);
  const decisionAsks = asks.flatMap((ask) => (ask.kind === 'decide' ? [ask.card] : []));

  return html`
    <section class="section" id="asks">
      <h2>Needed from you</h2>
      <h3 class="headline">${headlineFor(asks, decisionAsks)}</h3>
      ${
        asks.length > 0 &&
        html`
          <ol class="asks">
            ${asks.map((ask, index) => renderAskRow(board, ask, index + 1))}
          </ol>
          <p class="quiet">Reply in the chat with the code shown, or in your own words.</p>`
      }
      ${decisionAsks.map((card) => renderDecisionCard(card, workHeldUpBy(board, card)))}
    </section>`;
}

function headlineFor(asks: readonly Ask[], decisionAsks: readonly DecisionCard[]): string {
  if (asks.length === 0) return 'Nothing is waiting on you.';
  const count = asks.length === 1 ? 'One thing needs you' : `${asks.length} things need you`;
  if (decisionAsks.length === 0) return `${count}.`;

  const hardToUndo = decisionAsks.filter((card) => !isCheapToReverse(card.reversalCost));
  if (hardToUndo.length === 0) return `${count}. Every choice among them is cheap to undo.`;
  return hardToUndo.length === 1
    ? `${count}. One choice is hard to undo; take that one slowly.`
    : `${count}. ${hardToUndo.length} choices are hard to undo; take those slowly.`;
}

function renderAskRow(board: Board, ask: Ask, number: number): SafeHtml {
  switch (ask.kind) {
    case 'confirm-problems': {
      const [onlyProblem, ...others] = ask.problems;
      const reply =
        others.length === 0 && onlyProblem !== undefined ? `${onlyProblem.id} yes` : 'problems yes';
      return html`
        <li class="ask" id="ask-${number}">
          <span class="ask__number">${number}</span>
          <div class="ask__what">
            <strong>Is the problem understood correctly?</strong>
            <span>${describeUnconfirmedWork(board)}</span>
          </div>
          <a class="ask__jump" href="#problem">See the problem</a>
          <kbd>${reply}</kbd>
        </li>`;
    }
    case 'decide': {
      const { decision } = ask.card;
      const isReconfirmation = ask.card.lane === 'awaiting-reconfirmation';
      const heldUp = workHeldUpBy(board, ask.card);
      const preferred = decision.options.find(
        (option) => option.key === (isReconfirmation ? decision.chosen : decision.recommended),
      );
      return html`
        <li class="ask" id="ask-${number}">
          <span class="ask__number">${number}</span>
          <div class="ask__what">
            <strong>${decision.question}</strong>
            <span>
              ${preferred !== undefined && `${isReconfirmation ? 'Chosen earlier' : 'Recommended'}: ${preferred.name}.`}
              ${isReconfirmation && 'The ground under it has moved; keep it or change it.'}
              ${heldUp.length > 0 && `Holds up: ${heldUp.join('; ')}.`}
            </span>
          </div>
          ${reversalMeter(ask.card.reversalCost)}
          <a class="ask__jump" href="#${decision.id}">Compare options</a>
          <kbd>${decision.id} ${isReconfirmation ? 'keep' : (decision.recommended ?? 'a')}</kbd>
        </li>`;
    }
    case 'answer':
      return html`
        <li class="ask" id="ask-${number}">
          <span class="ask__number">${number}</span>
          <div class="ask__what">
            <strong>${ask.question.statement}</strong>
          </div>
          <kbd>${ask.question.id} …</kbd>
        </li>`;
  }
}

/** Says plainly when work has gone ahead of the confirmation it is asking for. */
function describeUnconfirmedWork(board: Board): string {
  const startedCount = board.plan.filter((step) => step.slice.status !== 'planned').length;
  const mergedCount = board.plan.filter((step) => step.slice.status === 'merged').length;
  if (startedCount === 0) return 'Nothing is built until this is confirmed.';
  return mergedCount === 0
    ? 'Work has started on this reading of the problem. Nothing has merged, so a correction only costs rework.'
    : `Work has started on this reading of the problem, and ${mergedCount} pull requests have merged.`;
}
