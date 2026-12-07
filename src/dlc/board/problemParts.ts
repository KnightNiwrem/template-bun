import type { Problem } from '../records.ts';
import type { Board } from './boardModel.ts';
import { html, type SafeHtml } from './safeHtml.ts';
import { recordId } from './scales.ts';

const PROGRESS_STATES = ['merged', 'in-review', 'in-progress', 'planned'] as const;

/**
 * Shows the parts of the board's problem as cards: each part's title and status, how many of its
 * decisions wait on the user, and how far its slices have got.
 */
export function renderProblemParts(board: Board): SafeHtml | false {
  if (board.subProblems.length === 0) return false;

  return html`
    <div class="panel">
      <p class="eyebrow">${board.subProblems.length} parts of this problem</p>
      <ol class="parts">
        ${board.subProblems.map((problem) => renderPart(board, problem))}
      </ol>
    </div>`;
}

function renderPart(board: Board, problem: Problem): SafeHtml {
  const waitingCount = board.decisionCards.filter(
    (card) =>
      card.decision.problem === problem.id &&
      (card.lane === 'awaiting-answer' || card.lane === 'awaiting-reconfirmation'),
  ).length;
  const slices = board.plan
    .map((step) => step.slice)
    .filter((slice) => slice.problem === problem.id);

  return html`
    <li class="part part--${problem.status}" title="${problem.statement}">
      <div class="part__top">
        ${recordId(problem.id)}
        <span class="part__state">${problem.status}</span>
        ${waitingCount > 0 && html`<span class="part__waiting">${waitingCount} need you</span>`}
      </div>
      <strong class="part__title">${problem.title}</strong>
      ${
        slices.length > 0 &&
        html`
          <div class="progress" role="img" aria-label="${slices.length} slices">
            ${PROGRESS_STATES.flatMap((state) =>
              slices
                .filter((slice) => slice.status === state)
                .map(() => html`<i class="progress__slice progress__slice--${state}"></i>`),
            )}
          </div>
          <span class="part__slices">
            ${slices.filter((slice) => slice.status === 'merged').length} of ${slices.length} slices
            merged
          </span>`
      }
    </li>`;
}
