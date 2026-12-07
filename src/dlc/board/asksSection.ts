import { isCheapToReverse } from '../decisionStanding.ts';
import { type Ask, listAsks, workHeldUpBy } from './asks.ts';
import type { Board, DecisionCard } from './boardModel.ts';
import { renderDecisionCard } from './decisionCards.ts';
import { html, type SafeHtml } from './safeHtml.ts';
import { reversalMeter } from './scales.ts';

/**
 * What is needed from the reader: a headline that says how many things and how weighty they are,
 * one numbered row per ask with the recommendation and what it blocks, and then each decision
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

  const hardToUndo = decisionAsks.filter((card) => !isCheapToReverse(card.reversalCost)).length;
  if (hardToUndo === 0) {
    return decisionAsks.length === 1
      ? `${count}. The decision among them is cheap to undo.`
      : `${count}. The ${decisionAsks.length} decisions among them are cheap to undo.`;
  }
  return hardToUndo === 1
    ? `${count}. One choice is hard to undo; take that one slowly.`
    : `${count}. ${hardToUndo} choices are hard to undo; take those slowly.`;
}

function renderAskRow(board: Board, ask: Ask, number: number): SafeHtml {
  switch (ask.kind) {
    case 'confirm-problems': {
      const [onlyProblem, ...others] = ask.problems;
      const reply =
        others.length === 0 && onlyProblem !== undefined ? `${onlyProblem.id} yes` : 'problem yes';
      return html`
        <li class="ask" id="ask-${number}">
          <span class="ask__number">${number}</span>
          <div class="ask__what">
            <strong>Confirm the problem is understood</strong>
            <span>${describeUnconfirmedWork(board)}</span>
          </div>
          <a class="ask__jump" href="#problem">See the problem</a>
          <kbd>${reply}</kbd>
        </li>`;
    }
    case 'decide': {
      const { decision } = ask.card;
      const isReconfirmation = ask.card.lane === 'awaiting-reconfirmation';
      const blocked = workHeldUpBy(board, ask.card);
      const preferred = decision.options.find(
        (option) => option.key === (isReconfirmation ? decision.chosen : decision.recommended),
      );
      return html`
        <li class="ask" id="ask-${number}">
          <span class="ask__number">${number}</span>
          <div class="ask__what">
            <strong>${isReconfirmation ? 'Re-confirm' : 'Decide'}: ${decision.title}</strong>
            <span>
              ${preferred !== undefined && `${isReconfirmation ? 'Chosen earlier' : 'Recommended'}: ${preferred.name}.`}
              ${isReconfirmation && 'What it rested on has changed; keep it or change it.'}
              ${blocked.length > 0 && `Until you answer, this cannot start: ${blocked.join('; ')}.`}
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
            ${
              ask.question.kind === 'question' &&
              ask.question.because !== undefined &&
              html`<span>${ask.question.because}</span>`
            }
          </div>
          <kbd>${ask.question.id}: your answer</kbd>
        </li>`;
  }
}

/** Says plainly when work has gone ahead of the confirmation it is asking for. */
function describeUnconfirmedWork(board: Board): string {
  const started = board.plan.filter((step) => step.slice.status !== 'planned');
  const mergedCount = board.plan.filter((step) => step.slice.status === 'merged').length;
  if (started.length === 0) return 'Nothing is built until this is confirmed.';

  const startedLines = started.reduce((total, step) => total + step.slice.estimatedLines, 0);
  const ahead = `Work has run ahead of this confirmation: ${started.length} of ${board.plan.length} pull requests, about ${startedLines.toLocaleString('en-US')} lines, are under way or written on this reading of the problem.`;
  return mergedCount === 0
    ? `${ahead} None has merged, so a correction costs rework on those and no rollback.`
    : `${ahead} ${mergedCount} have merged, so a correction may mean reverting them.`;
}
