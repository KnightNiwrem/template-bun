import type { Context, Problem } from '../records.ts';
import type { Board } from './boardModel.ts';
import { html, type SafeHtml } from './safeHtml.ts';
import { levelScale, recordId } from './scales.ts';

const CONTEXT_COLUMNS = [
  { kind: 'fact', heading: 'Facts', note: 'Observed; the source says where to look again.' },
  {
    kind: 'assumption',
    heading: 'Assumptions',
    note: 'Believed, not verified. Correct any that are wrong.',
  },
  {
    kind: 'constraint',
    heading: 'Constraints',
    note: 'Imposed from outside; the work must respect them.',
  },
] as const;

/** The shared understanding behind the work: the problem in full and the context it rests on. */
export function renderUnderstandingSection(board: Board): SafeHtml {
  return html`
    <section class="section" id="understanding">
      <h2>What this rests on</h2>
      ${renderProblemBrief(board.problem)}
      <div class="context">
        ${CONTEXT_COLUMNS.map((column) => {
          const contexts = board.understanding.filter((context) => context.kind === column.kind);
          return html`
            <div class="context__column">
              <h3>${column.heading}</h3>
              <p class="quiet">${column.note}</p>
              <ul>${contexts.map(renderContext)}</ul>
              ${contexts.length === 0 && html`<p class="quiet">None recorded.</p>`}
            </div>`;
        })}
      </div>
    </section>`;
}

function renderProblemBrief(problem: Problem): SafeHtml {
  return html`
    <dl class="brief">
      ${briefEntry('Who is affected', problem.affected)}
      ${briefEntry('Evidence', problem.evidence)}
      ${briefEntry('Outcome wanted', [problem.desiredOutcome])}
      ${briefEntry('Solved when', problem.successSignals)}
      ${briefEntry('Not in scope', problem.nonGoals)}
      ${briefEntry('Rethink the problem when', problem.revisitWhen)}
    </dl>`;
}

function briefEntry(label: string, items: readonly string[]): SafeHtml | false {
  return (
    items.length > 0 &&
    html`
      <div>
        <dt>${label}</dt>
        <dd><ul>${items.map((item) => html`<li>${item}</li>`)}</ul></dd>
      </div>`
  );
}

function renderContext(context: Context): SafeHtml {
  return html`
    <li class="context__item context__item--${context.status}">
      <p class="context__statement">${recordId(context.id)} ${context.statement}</p>
      ${context.status === 'invalidated' && html`<span class="tag tag--alert">No longer true</span>`}
      ${context.kind === 'assumption' && levelScale('Confidence', context.confidence)}
      ${context.kind === 'assumption' && html`<p class="context__source">Verify by: ${context.verifyBy}</p>`}
      ${
        context.kind !== 'question' &&
        html`<p class="context__source">${context.source} (as of ${context.asOf})</p>`
      }
    </li>`;
}
