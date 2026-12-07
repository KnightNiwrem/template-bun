import type { Decision, DecisionOption, Diagram, Sample } from '../../records.ts';
import { layoutDiagramFamily, renderDiagram } from '../graph/flowDiagram.ts';
import { html, type SafeHtml } from '../safeHtml.ts';
import { optionKey } from '../scales.ts';

/**
 * Shows what each option looks like instead of describing it: pictures of how things would work,
 * stacked so that the same node lines up in each, and sample tables of what would be produced.
 */
export function renderOptionShowcase(decision: Decision): SafeHtml | false {
  const pictured = decision.options.filter((option) => option.picture !== undefined);
  const sampled = decision.options.filter((option) => option.sample !== undefined);
  if (pictured.length === 0 && sampled.length === 0 && decision.today === undefined) return false;

  return html`
    <div class="showcase">
      ${(pictured.length > 0 || decision.today !== undefined) && renderPictures(decision, pictured)}
      ${
        sampled.length > 0 &&
        html`
          <div class="samples">
            ${sampled.map((option) => renderSample(decision, option, option.sample))}
          </div>`
      }
    </div>`;
}

function renderPictures(decision: Decision, pictured: readonly DecisionOption[]): SafeHtml {
  const pictures = pictured.flatMap((option) =>
    option.picture === undefined ? [] : [option.picture],
  );
  const family: Diagram[] = decision.today === undefined ? pictures : [decision.today, ...pictures];
  const layout = layoutDiagramFamily(family);

  return html`
    <div class="pictures">
      ${
        decision.today !== undefined &&
        html`
          <figure class="picture">
            <figcaption>Today</figcaption>
            ${renderDiagram(decision.today, layout, 'How it works today')}
          </figure>`
      }
      ${pictured.map(
        (option) => html`
          <figure class="picture ${preferenceClass(decision, option)}" data-option="${option.key}">
            ${renderCaption(decision, option)}
            ${
              option.picture !== undefined &&
              renderDiagram(
                option.picture,
                layout,
                `How it works with ${option.name}`,
                decision.today,
              )
            }
          </figure>`,
      )}
      <p class="legend">
        <span class="legend__swatch legend__swatch--added"></span> new
        <span class="legend__swatch legend__swatch--removed"></span> goes away
        <span class="legend__swatch legend__swatch--pain"></span> where it hurts
      </p>
    </div>`;
}

function renderSample(
  decision: Decision,
  option: DecisionOption,
  sample: Sample | undefined,
): SafeHtml {
  if (sample === undefined) return html``;
  return html`
    <figure class="sample ${preferenceClass(decision, option)}" data-option="${option.key}">
      ${renderCaption(decision, option)}
      <div class="sample__scroll">
        <table>
          <thead>
            <tr>${sample.columns.map((column) => html`<th>${column}</th>`)}</tr>
          </thead>
          <tbody>
            ${sample.rows.map((row) => html`<tr>${row.map((cell) => html`<td>${cell}</td>`)}</tr>`)}
          </tbody>
        </table>
      </div>
      ${sample.caption !== undefined && html`<p class="sample__note">${sample.caption}</p>`}
    </figure>`;
}

function renderCaption(decision: Decision, option: DecisionOption): SafeHtml {
  return html`<figcaption>${optionKey(option.key)} ${option.name} ${preferenceTag(decision, option)}</figcaption>`;
}

/** Marks the option the user is steered towards: the current choice, else the recommendation. */
export function preferenceClass(decision: Decision, option: DecisionOption): string {
  return preferredKey(decision) === option.key ? 'is-preferred' : '';
}

export function preferenceTag(decision: Decision, option: DecisionOption): SafeHtml | false {
  if (preferredKey(decision) !== option.key) return false;
  return html`<span class="tag">${decision.chosen === undefined ? 'Recommended' : 'Current choice'}</span>`;
}

function preferredKey(decision: Decision): string | undefined {
  return decision.chosen ?? decision.recommended;
}
