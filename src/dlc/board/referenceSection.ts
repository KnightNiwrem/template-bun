import type { Context, Problem } from '../records.ts';
import type { Board } from './boardModel.ts';
import { html, type SafeHtml } from './safeHtml.ts';
import { levelScale, recordId } from './scales.ts';

const KIND_ORDER: readonly Context['kind'][] = ['constraint', 'assumption', 'fact', 'question'];

/**
 * Material to look things up in, folded away so it does not compete with the briefing: the
 * problems in full, and the constraints, assumptions, and facts the work rests on with their
 * sources.
 */
export function renderReferenceSection(board: Board): SafeHtml {
  const problems = [board.problem, ...board.subProblems];
  const understanding = [...board.understanding].sort(
    (left, right) => KIND_ORDER.indexOf(left.kind) - KIND_ORDER.indexOf(right.kind),
  );

  return html`
    <section class="section" id="reference">
      <h2>Reference</h2>
      <details class="fold">
        <summary>
          ${problems.length === 1 ? 'The problem' : `The problem and its ${problems.length - 1} parts`}
          in full
        </summary>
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
      </details>
      ${
        understanding.length > 0 &&
        html`
          <details class="fold">
            <summary>What this rests on: ${describeKinds(understanding)}</summary>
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
            </div>
          </details>`
      }
    </section>`;
}

function describeKinds(understanding: readonly Context[]): string {
  return (['constraint', 'assumption', 'fact'] as const)
    .map((kind) => {
      const count = understanding.filter((context) => context.kind === kind).length;
      return count === 0 ? '' : `${count} ${kind}${count === 1 ? '' : 's'}`;
    })
    .filter((part) => part !== '')
    .join(', ');
}

function renderProblemRow(problem: Problem): SafeHtml {
  return html`
    <tr>
      <th scope="row">${problem.title} <small>${recordId(problem.id)} ${problem.status}</small></th>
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
        ${isInvalidated ? html`<s>${context.statement}</s>` : context.statement}
        ${isInvalidated && html`<span class="tag tag--alert">No longer true</span>`}
        ${context.kind === 'assumption' && html`<small>To check: ${context.verifyBy}</small>`}
        <small>${recordId(context.id)}</small>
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
