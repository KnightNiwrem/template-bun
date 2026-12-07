import type { Problem } from '../records.ts';
import { html, type SafeHtml } from './safeHtml.ts';

type Measure = Problem['measures'][number];

/** Above this, one mark per unit stops being countable and a bar shows the share instead. */
const MOST_UNITS_DRAWN = 60;

/**
 * Draws how big a problem is: each counted fact as a large number, and when it is part of a
 * whole, the whole as one mark per unit with the part filled in.
 */
export function renderMeasureTiles(measures: readonly Measure[]): SafeHtml | false {
  if (measures.length === 0) return false;
  return html`<ul class="measures">${measures.map(renderMeasure)}</ul>`;
}

function renderMeasure(measure: Measure): SafeHtml {
  const format = (count: number): string => count.toLocaleString('en-US');

  return html`
    <li class="measure">
      <p class="measure__value">
        ${format(measure.value)}
        ${measure.outOf !== undefined && html`<span>of ${format(measure.outOf)}</span>`}
      </p>
      ${measure.outOf !== undefined && renderShare(measure.value, measure.outOf)}
      <p class="measure__label">${measure.label}</p>
    </li>`;
}

function renderShare(value: number, outOf: number): SafeHtml {
  const isCountable =
    Number.isInteger(value) && Number.isInteger(outOf) && outOf <= MOST_UNITS_DRAWN;
  if (!isCountable) {
    return html`
      <div class="share" aria-hidden="true"><b style="width: ${(value / outOf) * 100}%"></b></div>`;
  }
  return html`
    <div class="units" aria-hidden="true">
      ${Array.from({ length: outOf }, (_, index) => html`<i class="${index < value ? 'is-counted' : ''}"></i>`)}
    </div>`;
}
