import type { Context } from '../../records.ts';
import { html, type SafeHtml } from '../safeHtml.ts';

/**
 * Draws what a decision stands on: the decision as a slab, and under it one pillar for each
 * constraint, assumption, or fact it rests on. A pillar that is no longer true is drawn broken,
 * so a decision whose ground has moved is seen to be standing on less than it was.
 *
 * @param standing what rests on the pillars, in a few words
 */
export function renderFoundation(standing: string, restsOn: readonly Context[]): SafeHtml | false {
  if (restsOn.length === 0) return false;

  return html`
    <figure class="foundation">
      <div class="foundation__slab">${standing}</div>
      <ul class="foundation__pillars">
        ${restsOn.map((context) => {
          const isBroken = context.status === 'invalidated';
          return html`
            <li class="foundation__pillar ${isBroken ? 'foundation__pillar--broken' : ''}">
              <span class="kind kind--${context.kind}">${context.kind}</span>
              <span class="foundation__statement">
                ${isBroken ? html`<s>${context.statement}</s>` : context.statement}
              </span>
              ${isBroken && html`<strong class="foundation__verdict">No longer true</strong>`}
              ${
                !isBroken &&
                context.kind === 'assumption' &&
                html`<span class="quiet">Not yet proven. Confidence: ${context.confidence}.</span>`
              }
            </li>`;
        })}
      </ul>
      <div class="foundation__ground"></div>
    </figure>`;
}
