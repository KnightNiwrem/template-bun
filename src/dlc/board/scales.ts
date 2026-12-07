import type { ReversalCost } from '../records.ts';
import { html, type SafeHtml } from './safeHtml.ts';

/** Small visual scales shared by the board's sections. */

export const REVERSAL_COST_LABEL: Record<ReversalCost, string> = {
  irreversible: 'Cannot be undone',
  costly: 'Costly to undo',
  cheap: 'Cheap to undo',
  trivial: 'Trivial to undo',
};

const REVERSAL_COST_MEANING: Record<ReversalCost, string> = {
  irreversible: 'Others build on it, or data, money, or trust is spent.',
  costly: 'Days of rework, a migration, or several pull requests.',
  cheap: 'One small pull request.',
  trivial: 'Minutes; a setting or a single line.',
};

const FOUR_SEGMENTS = html`<i></i><i></i><i></i><i></i>`;

/**
 * A four-step meter: the more segments filled, the harder the choice is to undo. Pointing at it
 * says what that level of cost means.
 */
export function reversalMeter(cost: ReversalCost): SafeHtml {
  return html`
    <span class="undo undo--${cost}" title="${REVERSAL_COST_MEANING[cost]}">
      <span class="meter" aria-hidden="true">${FOUR_SEGMENTS}</span>
      <span class="undo__label">${REVERSAL_COST_LABEL[cost]}</span>
    </span>`;
}

export function recordId(id: string): SafeHtml {
  return html`<span class="id">${id}</span>`;
}

/** The option's key, drawn like the reply codes because it is what the user types to choose it. */
export function optionKey(key: string): SafeHtml {
  return html`<span class="option__key">${key}</span>`;
}
