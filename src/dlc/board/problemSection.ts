import type { Context, Problem } from '../records.ts';
import type { Board } from './boardModel.ts';
import { renderMeasureTiles } from './measureTiles.ts';
import { html, type SafeHtml } from './safeHtml.ts';
import { levelScale } from './scales.ts';
import { renderStory } from './storyStrip.ts';

const CONFIDENCE_ORDER = ['low', 'medium', 'high'] as const;

/**
 * The understanding the rest of the briefing depends on, shown before anything is asked: how
 * things go today and where it hurts, how big that is, how things would go under the proposal
 * and how it works underneath, what would count as solved, the parts the problem breaks into,
 * and the assumptions that are not yet proven.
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
  const hasStories = problem.picture !== undefined || problem.proposal !== undefined;

  return html`
    <section class="section" id="problem">
      <h2>The problem and the proposal</h2>
      ${
        hasStories &&
        html`
          <div class="panel">
            ${problem.picture !== undefined && renderStory(problem.picture, 'Today')}
            ${renderMeasureTiles(problem.measures)}
            ${
              problem.proposal !== undefined &&
              html`<div class="divided">${renderStory(problem.proposal, 'Proposed', problem.picture)}</div>`
            }
            ${
              problem.mechanism !== undefined &&
              html`<div class="divided">${renderStory(problem.mechanism, 'How it works')}</div>`
            }
          </div>`
      }
      ${renderTerms(problem)}
      ${board.subProblems.length > 0 && renderParts(board)}
      ${assumptions.length > 0 && renderAssumptions(assumptions)}
    </section>`;
}

function confidenceOf(context: Context): (typeof CONFIDENCE_ORDER)[number] {
  return context.kind === 'assumption' ? context.confidence : 'high';
}

/** Who is affected, the evidence, what would count as solved, and what is left out. */
function renderTerms(problem: Problem): SafeHtml {
  const column = (heading: string, items: readonly string[]): SafeHtml | false =>
    items.length > 0 &&
    html`
      <div>
        <h3>${heading}</h3>
        <ul>
          ${items.map((item) => html`<li>${item}</li>`)}
        </ul>
      </div>`;

  return html`
    <div class="panel terms">
      ${column('Who is affected', problem.affected)}
      ${column('Evidence', problem.evidence)}
      ${column('Solved when', problem.successSignals)}
      ${column('Not in scope', problem.nonGoals)}
    </div>`;
}

function renderParts(board: Board): SafeHtml {
  return html`
    <div class="panel">
      <h3>The problem has ${board.subProblems.length} parts</h3>
      <ol class="parts">
        ${board.subProblems.map((part) => renderPart(board, part))}
      </ol>
      ${renderWorkOnTheWhole(board)}
    </div>`;
}

/** Accounts for the pull requests that serve the problem as a whole, so the parts add up. */
function renderWorkOnTheWhole(board: Board): SafeHtml | false {
  const count = board.plan.filter((step) => step.slice.problem === board.problem.id).length;
  return (
    count > 0 &&
    html`
      <p class="quiet">
        ${count} more pull ${count === 1 ? 'request serves' : 'requests serve'} the problem as a
        whole.
      </p>`
  );
}

function renderPart(board: Board, part: Problem): SafeHtml {
  const slices = board.plan.map((step) => step.slice).filter((slice) => slice.problem === part.id);
  const mergedCount = slices.filter((slice) => slice.status === 'merged').length;
  const count = `${slices.length} pull ${slices.length === 1 ? 'request' : 'requests'}`;

  return html`
    <li class="part">
      <strong class="part__title">${part.title}</strong>
      <p class="part__statement">${part.statement}</p>
      ${
        slices.length > 0 &&
        html`<p class="part__foot">${mergedCount > 0 ? `${mergedCount} of ${count} merged` : count}</p>`
      }
    </li>`;
}

function renderAssumptions(assumptions: readonly Context[]): SafeHtml {
  return html`
    <div class="panel" id="unproven">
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
              </p>
            </li>`,
        )}
      </ul>
    </div>`;
}
