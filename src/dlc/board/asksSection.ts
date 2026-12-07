import {
  isCheapToReverse,
  proposedOption,
  type ReconfirmationReason,
} from '../decisionStanding.ts';
import {
  type Ask,
  describeAskCount,
  listAsks,
  reversalCostOfProposedAnswer,
  workHeldUpBy,
} from './asks.ts';
import type { Board, DecisionCard, PlanStep } from './boardModel.ts';
import { renderDecisionCard } from './decisionCards.ts';
import { renderDecisionMap } from './decisionMap.ts';
import { renderProblemDepth } from './problemSection.ts';
import { renderReviewGuide } from './reviewGuide.ts';
import { html, type SafeHtml } from './safeHtml.ts';
import { reversalMeter } from './scales.ts';

/**
 * What is needed from the reader: a headline that says how many things and how weighty they are,
 * then one row per ask. A row carries only what is needed to answer: the question, the answer
 * proposed and what it is preferred over, what undoing it would cost, and the reply to type. The reasoning behind an ask,
 * including the work it holds up, opens from its row, so a reader takes in the whole list before
 * any one of them.
 */
export function renderAsksSection(board: Board): SafeHtml {
  const asks = listAsks(board);

  return html`
    <section class="section" id="asks">
      <h2>${headlineFor(asks)}</h2>
      ${
        asks.length > 0 &&
        html`
          <p class="quiet">
            Reply with the code shown, or in your own words. Rows open for the reasoning.
          </p>
          ${renderDecisionMap(board)}
          <ol class="asks">
            ${asks.map((ask, index) => renderAsk(board, ask, index + 1))}
          </ol>
          ${renderReplyForAll(asks)}`
      }
    </section>`;
}

function isHardToUndo(card: DecisionCard): boolean {
  return !isCheapToReverse(reversalCostOfProposedAnswer(card));
}

function headlineFor(asks: readonly Ask[]): string {
  const hardToUndo = asks.filter((ask) => ask.kind === 'decide' && isHardToUndo(ask.card)).length;
  const count = describeAskCount(asks);
  if (hardToUndo === 0) return `${count}.`;
  return hardToUndo === 1
    ? `${count}. One choice is hard to undo; take that one slowly.`
    : `${count}. ${hardToUndo} choices are hard to undo; take those slowly.`;
}

/** The reply that answers an ask the way the briefing proposes, when there is one. */
function proposedReply(ask: Ask): string | undefined {
  switch (ask.kind) {
    case 'confirm-problems': {
      const [onlyProblem, ...others] = ask.problems;
      return others.length === 0 && onlyProblem !== undefined
        ? `${onlyProblem.id} yes`
        : 'problem yes';
    }
    case 'decide': {
      const { decision } = ask.card;
      const proposedKey = proposedOption(decision)?.key ?? decision.options[0]?.key ?? 'a';
      return `${decision.id} ${proposedKey === decision.chosen ? 'keep' : proposedKey}`;
    }
    case 'answer':
    case 'review':
      return undefined;
  }
}

function renderAsk(board: Board, ask: Ask, number: number): SafeHtml {
  switch (ask.kind) {
    case 'confirm-problems':
      return renderFoldedAsk(
        number,
        html`
          <strong>Is this the right problem to solve?</strong>
          <span>${describeUnconfirmedWork(board)}</span>`,
        html`<kbd>${proposedReply(ask)}</kbd>`,
        html`
          ${renderProblemDepth(board)}
          <p class="reply">
            To answer, reply to the agent: <kbd>${proposedReply(ask)}</kbd> or say what to change.
          </p>`,
      );
    case 'decide': {
      const { card } = ask;
      const isReconfirmation = card.lane === 'awaiting-reconfirmation';
      return renderFoldedAsk(
        number,
        html`
          <strong>${isReconfirmation && 'Re-confirm: '}${card.decision.question}</strong>
          <span>
            ${describeProposal(card)}
            ${card.reconfirmationReasons.map(describeMovedGround)}
          </span>`,
        html`${reversalMeter(reversalCostOfProposedAnswer(card))} <kbd>${proposedReply(ask)}</kbd>`,
        renderDecisionCard(card, workHeldUpBy(board, card), board.problem.picture),
      );
    }
    case 'answer':
      return html`
        <li class="ask" id="ask-${number}">
          <div class="ask__row">
            <span class="ask__number">${number}</span>
            <span class="ask__what">
              <strong>${ask.question.statement}</strong>
              ${
                ask.question.kind === 'question' &&
                html`
                  <span>
                    ${ask.question.because}
                    ${
                      ask.question.assumedMeanwhile !== undefined &&
                      `Until you answer, the agent assumes: ${ask.question.assumedMeanwhile}`
                    }
                  </span>`
              }
            </span>
            <kbd>${ask.question.id}: your answer</kbd>
          </div>
        </li>`;
    case 'review':
      return renderFoldedAsk(
        number,
        html`<strong>${describeReview(ask.steps)}</strong>`,
        html``,
        renderReviewGuide(board, ask.steps),
      );
  }
}

/** A row that opens to the reasoning behind it. Rows share a name so that one is open at a time. */
function renderFoldedAsk(
  number: number,
  what: SafeHtml,
  answer: SafeHtml,
  detail: SafeHtml,
): SafeHtml {
  return html`
    <li class="ask" id="ask-${number}">
      <details name="ask">
        <summary class="ask__row">
          <span class="ask__number">${number}</span>
          <span class="ask__what">${what}</span>
          ${answer}
        </summary>
        <div class="ask__detail">${detail}</div>
      </details>
    </li>`;
}

/** What the briefing proposes for a decision: a recommendation, a change of course, or to keep it. */
function describeProposal(card: DecisionCard): string | false {
  const { decision } = card;
  const proposed = proposedOption(decision);
  if (proposed === undefined) return false;
  if (card.lane !== 'awaiting-reconfirmation') {
    const alternatives = decision.options
      .filter((option) => option !== proposed)
      .map((option) => option.name);
    return `Recommended: ${proposed.name}, over ${alternatives.join(' or ')}.`;
  }

  const current = decision.options.find((option) => option.key === decision.chosen);
  return proposed.key === decision.chosen
    ? `Chosen earlier: ${proposed.name}.`
    : `Now recommended: ${proposed.name}, in place of ${current?.name}.`;
}

/** Why a decision is back in front of the reader, in a sentence that needs no record IDs. */
function describeMovedGround(reason: ReconfirmationReason): string {
  switch (reason.kind) {
    case 'review-date-passed':
      return `It was due another look by ${reason.reviewBy}.`;
    case 'basis-invalidated':
      return `No longer true: ${reason.context.statement}`;
    case 'problem-invalidated':
      return 'The problem it serves is no longer held to be true.';
  }
}

function describeReview(steps: readonly PlanStep[]): string {
  const totalLines = steps.reduce((total, step) => total + step.slice.estimatedLines, 0);
  const [onlyStep, ...others] = steps;
  return others.length === 0 && onlyStep !== undefined
    ? `Review the open pull request: ${onlyStep.slice.title}, about ${totalLines} lines`
    : `Review the ${steps.length} open pull requests, about ${totalLines.toLocaleString('en-US')} lines in all`;
}

/**
 * One reply that accepts what is proposed, for a reader who agrees. It leaves out choices that
 * are hard to undo and choices whose ground has moved, since each of those deserves its own
 * look, and it is offered only when it saves typing.
 */
function renderReplyForAll(asks: readonly Ask[]): SafeHtml | false {
  const isAcceptedTogether = (ask: Ask): boolean =>
    ask.kind === 'confirm-problems' ||
    (ask.kind === 'decide' &&
      ask.card.lane === 'awaiting-answer' &&
      ask.card.decision.recommended !== undefined &&
      !isHardToUndo(ask.card));
  const accepted = asks
    .map((ask, index) => ({ ask, number: index + 1 }))
    .filter(({ ask }) => isAcceptedTogether(ask));
  if (accepted.length < 2) return false;
  const numbers = accepted.map(({ number }) => number);

  return html`
    <p class="reply-for-all">
      ${
        accepted.length === asks.length
          ? 'Agree with all of it?'
          : `Agree with numbers ${numbers.slice(0, -1).join(', ')} and ${numbers.at(-1)}?`
      }
      Reply <kbd>${accepted.map(({ ask }) => proposedReply(ask)).join(', ')}</kbd>
    </p>`;
}

/** Says plainly when work has gone ahead of the confirmation it is asking for. */
function describeUnconfirmedWork(board: Board): string {
  const started = board.plan.filter((step) => step.slice.status !== 'planned');
  const mergedCount = board.plan.filter((step) => step.slice.status === 'merged').length;
  if (started.length === 0) return 'Nothing is built until you confirm it.';

  const ahead = `Work ran ahead of this question: ${started.length} of ${board.plan.length} pull requests are already written or under way.`;
  return mergedCount === 0
    ? `${ahead} None has merged, so a correction costs rework, not a rollback.`
    : `${ahead} ${mergedCount} ${mergedCount === 1 ? 'has' : 'have'} merged, so a correction may mean reverting.`;
}
