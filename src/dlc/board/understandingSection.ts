import type { Context, Problem } from '../records.ts';
import type { Board } from './boardModel.ts';
import { layoutDiagramFamily, renderDiagram } from './graph/flowDiagram.ts';
import { html, type SafeHtml } from './safeHtml.ts';
import { levelScale, recordId } from './scales.ts';

const KIND_ORDER: readonly Context['kind'][] = ['constraint', 'assumption', 'fact', 'question'];

/**
 * The shared understanding behind the work: a picture of how things work today for each part of
 * the problem that has one (the problem's own picture opens the board), the problems as a table,
 * and the context as a table ordered by how much it binds.
 */
export function renderUnderstandingSection(board: Board): SafeHtml {
  const problems = [board.problem, ...board.subProblems];
  const understanding = [...board.understanding].sort(
    (left, right) => KIND_ORDER.indexOf(left.kind) - KIND_ORDER.indexOf(right.kind),
  );

  return html`
    <section class="section" id="understanding">
      <h2>What this rests on</h2>
      ${board.subProblems.map(renderProblemPicture)}
      <div class="scroll">
        <table class="grid-table">
          <thead>
            <tr>
              <th>Problem</th>
              <th>Who has what difficulty</th>
              <th>Solved when</th>
              <th>Not in scope</th>
            </tr>
          </thead>
          <tbody>
            ${problems.map(renderProblemRow)}
          </tbody>
        </table>
      </div>
      ${
        understanding.length > 0 &&
        html`
          <div class="scroll">
            <table class="grid-table">
              <thead>
                <tr>
                  <th>Kind</th>
                  <th>What</th>
                  <th>Confidence</th>
                  <th>Where it comes from</th>
                </tr>
              </thead>
              <tbody>
                ${understanding.map(renderContextRow)}
              </tbody>
            </table>
          </div>`
      }
    </section>`;
}

function renderProblemPicture(problem: Problem): SafeHtml | false {
  if (problem.picture === undefined) return false;
  return html`
    <figure class="panel">
      <figcaption>${recordId(problem.id)} How it works today, and where it hurts</figcaption>
      <div class="scroll">
        ${renderDiagram(problem.picture, layoutDiagramFamily([problem.picture]), problem.statement)}
      </div>
    </figure>`;
}

function renderProblemRow(problem: Problem): SafeHtml {
  return html`
    <tr>
      <th scope="row">${recordId(problem.id)} ${problem.title} <small>${problem.status}</small></th>
      <td>${problem.statement}</td>
      <td>${renderCellList(problem.successSignals)}</td>
      <td>${renderCellList(problem.nonGoals)}</td>
    </tr>`;
}

function renderContextRow(context: Context): SafeHtml {
  const isInvalidated = context.status === 'invalidated';
  return html`
    <tr class="context-row context-row--${context.status}">
      <td><span class="kind kind--${context.kind}">${context.kind}</span></td>
      <td>
        ${recordId(context.id)} ${isInvalidated ? html`<s>${context.statement}</s>` : context.statement}
        ${isInvalidated && html`<span class="tag tag--alert">No longer true</span>`}
        ${context.kind === 'assumption' && html`<small>Verify by: ${context.verifyBy}</small>`}
      </td>
      <td>${context.kind === 'assumption' && levelScale('', context.confidence)}</td>
      <td>
        ${context.kind === 'question' ? context.askedOf : context.source}
        <small>as of ${context.asOf}</small>
      </td>
    </tr>`;
}

function renderCellList(items: readonly string[]): SafeHtml {
  return html`<ul>${items.map((item) => html`<li>${item}</li>`)}</ul>`;
}
