import type { DecisionOption, ReversalCost } from '../records.ts';
import { html, type SafeHtml } from './safeHtml.ts';

/** Small visual scales shared by the board's sections. */

export const REVERSAL_COST_LABEL: Record<ReversalCost, string> = {
  irreversible: 'Cannot be undone',
  costly: 'Costly to undo',
  cheap: 'Cheap to undo',
  trivial: 'Trivial to undo',
};

export const REVERSAL_COST_MEANING: Record<ReversalCost, string> = {
  irreversible: 'Others build on it, or data, money, or trust is spent.',
  costly: 'Days of rework, a migration, or several pull requests.',
  cheap: 'One small pull request.',
  trivial: 'Minutes; a setting or a single line.',
};

const FOUR_SEGMENTS = html`<i></i><i></i><i></i><i></i>`;
const THREE_SEGMENTS = html`<i></i><i></i><i></i>`;

/** A four-step meter: the more segments filled, the harder the choice is to undo. */
export function reversalMeter(cost: ReversalCost): SafeHtml {
  return html`
    <span class="undo undo--${cost}">
      <span class="meter" aria-hidden="true">${FOUR_SEGMENTS}</span>
      <span class="undo__label">${REVERSAL_COST_LABEL[cost]}</span>
    </span>`;
}

type Level = 'low' | 'medium' | 'high';

/** A three-step scale with its name before it and `word` after it. */
function threeStepScale(name: string, level: Level, word: string): SafeHtml {
  return html`
    <span class="level level--${level}">
      ${name} <span class="meter" aria-hidden="true">${THREE_SEGMENTS}</span> ${word}
    </span>`;
}

export function levelScale(name: string, level: Level): SafeHtml {
  return threeStepScale(name, level, level);
}

const EFFORT_LEVEL = { small: 'low', medium: 'medium', large: 'high' } as const;

export function effortScale(effort: DecisionOption['effort']): SafeHtml {
  return threeStepScale('Effort', EFFORT_LEVEL[effort], effort);
}

/** Effort as a three-step scale followed by its word; the caller supplies the row or label. */
export function effortMeter(effort: DecisionOption['effort']): SafeHtml {
  return threeStepScale('', EFFORT_LEVEL[effort], effort);
}

export function recordId(id: string): SafeHtml {
  return html`<span class="id">${id}</span>`;
}

/** The option's key in a circle, as the user types it when answering. */
export function optionKey(key: string): SafeHtml {
  return html`<span class="option__key">${key}</span>`;
}
