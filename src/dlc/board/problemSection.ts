import type { Context, Problem } from '../records.ts';
import type { Board } from './boardModel.ts';
import { renderMeasureTiles } from './measureTiles.ts';
import { html, type SafeHtml } from './safeHtml.ts';
import { levelScale, recordId } from './scales.ts';
import { renderStory } from './storyStrip.ts';

const CONFIDENCE_ORDER = ['low', 'medium', 'high'] as const;
const PROGRESS_STATES = ['merged', 'in-review', 'in-progress', 'planned'] as const;

/**
 * The understanding the rest of the briefing depends on, shown before anything is asked: how
 * things go today and where it hurts, how big that is, how things would go under the proposal,
 * the parts the problem breaks into, and the assumptions that are not yet proven.
 */
export function renderProblemSection(board: Board): SafeHtml {
  const { problem } = board;
  const assumptions = board.understanding
    .filter((context) => context.kind === 'assumption' && context.status === 'active')
    .sort(
      (left, right) =>
        CONFIDENCE_ORDER.indexOf(confidenceOf(left)) -
        CONFIDENCE_ORDER.indexOf(confidenceOf(right)),
    );

  return html`
    <section class="section" id="problem">
      <h2>The problem and the proposal</h2>
      ${
        (problem.picture !== undefined || problem.proposal !== undefined) &&
        html`
          <div class="panel">
            ${problem.picture !== undefined && renderStory(problem.picture, 'Today')}
            ${renderMeasureTiles(problem.measures)}
            ${
              problem.proposal !== undefined &&
              html`<div class="proposal">${renderStory(problem.proposal, 'Proposed', problem.picture)}</div>`
            }
          </div>`
      }
      ${board.subProblems.length > 0 && renderParts(board)}
      ${assumptions.length > 0 && renderAssumptions(assumptions)}
    </section>`;
}

function confidenceOf(context: Context): (typeof CONFIDENCE_ORDER)[number] {
  return context.kind === 'assumption' ? context.confidence : 'high';
}

function renderParts(board: Board): SafeHtml {
  return html`
    <div class="panel">
      <h3>The problem has ${board.subProblems.length} parts</h3>
      <ol class="parts">
        ${board.subProblems.map((part) => renderPart(board, part))}
      </ol>
    </div>`;
}

function renderPart(board: Board, part: Problem): SafeHtml {
  const slices = board.plan.map((step) => step.slice).filter((slice) => slice.problem === part.id);
  const mergedCount = slices.filter((slice) => slice.status === 'merged').length;

  return html`
    <li class="part">
      <strong class="part__title">${part.title}</strong>
      <p class="part__statement">${part.statement}</p>
      <div class="part__foot">
        ${recordId(part.id)}
        ${
          slices.length > 0 &&
          html`
            <span class="progress" role="img" aria-label="${mergedCount} of ${slices.length} merged">
              ${PROGRESS_STATES.flatMap((state) =>
                slices
                  .filter((slice) => slice.status === state)
                  .map(() => html`<i class="progress__slice progress__slice--${state}"></i>`),
              )}
            </span>
            <span>${mergedCount} of ${slices.length} pull requests merged</span>`
        }
      </div>
    </li>`;
}

function renderAssumptions(assumptions: readonly Context[]): SafeHtml {
  return html`
    <div class="panel">
      <h3>Not yet proven</h3>
      <p class="quiet">The proposal rests on these assumptions. Correct any that are wrong.</p>
      <ul class="assumptions">
        ${assumptions.map(
          (assumption) => html`
            <li>
              <p>${assumption.statement}</p>
              <p class="assumption__check">
                ${assumption.kind === 'assumption' && levelScale('Confidence', assumption.confidence)}
                ${assumption.kind === 'assumption' && html`<span>To check: ${assumption.verifyBy}</span>`}
                ${recordId(assumption.id)}
              </p>
            </li>`,
        )}
      </ul>
    </div>`;
}
