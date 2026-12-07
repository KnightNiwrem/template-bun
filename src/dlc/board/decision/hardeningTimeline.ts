import type { DecisionCard } from '../boardModel.ts';
import { html, type SafeHtml } from '../safeHtml.ts';
import { REVERSAL_COST_LABEL } from '../scales.ts';

const LOCK_ICON = html`
  <svg class="icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
    <rect x="3" y="7" width="10" height="7" rx="1.5" />
    <path d="M5.2 7V5a2.8 2.8 0 0 1 5.6 0v2" fill="none" stroke-width="1.6" />
  </svg>`;

/**
 * Draws the moment a decision stops being cheap to change: an open stretch from now, a gate at
 * the event that hardens it, and a closed stretch in the colour of what undoing then costs.
 */
export function renderHardeningTimeline(card: DecisionCard): SafeHtml | false {
  const { decision } = card;
  if (decision.hardensWhen === undefined) return false;
  const gateLabel =
    card.hardensAtMergePosition === undefined
      ? 'Later'
      : `When pull request ${card.hardensAtMergePosition} merges`;

  return html`
    <figure class="hardening">
      <figcaption>When this gets harder to change</figcaption>
      <div class="hardening__track">
        <span class="hardening__open">Now: still easy to change</span>
        <span class="hardening__gate">${LOCK_ICON} ${gateLabel}</span>
        <span class="hardening__closed undo--${card.reversalCost}">
          ${REVERSAL_COST_LABEL[card.reversalCost]}
        </span>
      </div>
      <p class="hardening__event">What makes it harder to change: ${decision.hardensWhen}</p>
    </figure>`;
}
