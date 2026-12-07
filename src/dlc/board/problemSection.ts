import type { Context, Problem } from '../records.ts';
import { describeAskCount, listAsks } from './asks.ts';
import type { Board } from './boardModel.ts';
import { renderFlowDiagram } from './flowDiagram.ts';
import { renderMeasureTiles } from './measureTiles.ts';
import { html, type SafeHtml } from './safeHtml.ts';
import { describeWorkAhead } from './standing.ts';
import { renderStory } from './storyStrip.ts';

const CONFIDENCE_ORDER = ['low', 'medium', 'high'] as const;

/**
 * The top of the briefing, which must stand on its own: the problem as the title, how much is
 * needed from the reader and how far the work has run, how things go today and where it hurts, how big that is, how things
 * would go under the proposal with one line on how it works, and the least proven thing the
 * proposal rests on. Everything else about the problem is in `renderProblemDepth`, which a reader
 * opens only if they want it.
 */
export function renderProblemSection(board: Board): SafeHtml {
  const { problem } = board;
  const hasStories = problem.picture !== undefined || problem.proposal !== undefined;
  const asks = listAsks(board);
  const workAhead = describeWorkAhead(board);

  return html`
    <header class="section" id="problem">
      <p class="eyebrow">Briefing, as of ${board.asOf}</p>
      <h1>${problem.title}</h1>
      <p class="needs">
        ${asks.length > 0 && html`<a href="#asks">${describeAskCount(asks)}</a>`}
        ${workAhead !== undefined && html`<span>${workAhead}</span>`}
      </p>
      ${
        hasStories
          ? html`
              <div class="panel">
                ${problem.picture !== undefined && renderStory(problem.picture, 'Today')}
                ${renderMeasureTiles(problem.measures)}
                ${
                  problem.proposal !== undefined &&
                  html`<div class="divided">${renderStory(problem.proposal, 'Proposed', problem.picture)}</div>`
                }
              </div>`
          : html`
              <p class="lead">${problem.statement}</p>
              <p class="lead"><strong>Wanted:</strong> ${problem.desiredOutcome}</p>`
      }
      ${renderUnproven(board)}
      ${
        problem.mechanism !== undefined &&
        html`
          <details class="fold">
            <summary><span><strong>How it works:</strong> ${problem.mechanism.says}</span></summary>
            ${renderFlowDiagram(problem.mechanism)}
          </details>`
      }
    </header>`;
}

function confidenceOf(context: Context): (typeof CONFIDENCE_ORDER)[number] {
  return context.kind === 'assumption' ? context.confidence : 'high';
}

/**
 * The assumptions the proposal rests on: the least certain one stated on the page, and behind it
 * how that one will be checked, then the others with how each will be checked.
 */
function renderUnproven(board: Board): SafeHtml | false {
  const assumptions = board.understanding
    .filter((context) => context.kind === 'assumption' && context.status === 'active')
    .sort(
      (left, right) =>
        CONFIDENCE_ORDER.indexOf(confidenceOf(left)) -
        CONFIDENCE_ORDER.indexOf(confidenceOf(right)),
    );
  const [leastCertain, ...others] = assumptions;
  if (leastCertain === undefined) return false;

  return html`
    <details class="fold fold--caveat" id="unproven">
      <summary>
        <span>
          <strong>Not yet proven:</strong> ${leastCertain.statement}
          ${others.length > 0 && html`<span class="quiet">and ${others.length} more</span>`}
        </span>
      </summary>
      <ul class="assumptions">
        ${assumptions.map(
          (assumption) => html`
            <li>
              ${assumption !== leastCertain && html`<strong>${assumption.statement}</strong>`}
              ${
                assumption.kind === 'assumption' &&
                html`<span>Confidence: ${assumption.confidence}. To check: ${assumption.verifyBy}</span>`
              }
            </li>`,
        )}
      </ul>
    </details>`;
}

/**
 * The problem in depth, for a reader who is asked to confirm it or wants to check it: the
 * statement itself, who is affected, the evidence, what would count as solved, what is left out,
 * and the parts the problem breaks into.
 */
export function renderProblemDepth(board: Board): SafeHtml {
  const { problem } = board;

  return html`
    <div class="depth">
      <p class="lead">${problem.statement}</p>
      ${renderTerms(problem)}
      ${board.subProblems.length > 0 && renderParts(board)}
    </div>`;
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
    <div class="terms">
      ${column('Who is affected', problem.affected)}
      ${column('Evidence', problem.evidence)}
      ${column('Solved when', problem.successSignals)}
      ${column('Not in scope', problem.nonGoals)}
    </div>`;
}

/**
 * The parts of the problem, a line each, opening to the part's difficulty, what would solve it,
 * and what it leaves out.
 */
function renderParts(board: Board): SafeHtml {
  const sliceCount = (problemId: string): number =>
    board.plan.filter((step) => step.slice.problem === problemId).length;
  const servingTheWhole = sliceCount(board.problem.id);

  return html`
    <div class="parts">
      <h3>The problem has ${board.subProblems.length} parts</h3>
      ${board.subProblems.map(
        (part) => html`
          <details class="fold">
            <summary>
              <span>
                ${part.title}
                ${sliceCount(part.id) > 0 && html`<span class="quiet">${describePullRequests(board, part)}</span>`}
              </span>
            </summary>
            <p>${part.statement}</p>
            ${renderTerms(part)}
          </details>`,
      )}
      ${
        servingTheWhole > 0 &&
        html`
          <p class="quiet">
            ${servingTheWhole} more pull ${servingTheWhole === 1 ? 'request serves' : 'requests serve'}
            the problem as a whole.
          </p>`
      }
    </div>`;
}

function describePullRequests(board: Board, part: Problem): string {
  const slices = board.plan.map((step) => step.slice).filter((slice) => slice.problem === part.id);
  const mergedCount = slices.filter((slice) => slice.status === 'merged').length;
  const count = `${slices.length} pull ${slices.length === 1 ? 'request' : 'requests'}`;
  return mergedCount > 0 ? `${mergedCount} of ${count} merged` : count;
}
