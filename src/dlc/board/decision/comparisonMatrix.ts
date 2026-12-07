import type { Decision } from '../../records.ts';
import { html, type SafeHtml } from '../safeHtml.ts';
import { optionKey, reversalMeter } from '../scales.ts';
import { preferenceClass, preferenceTag } from './optionShowcase.ts';

const RATING_MEANING = { strong: 'does well', fair: 'partly', weak: 'does poorly' } as const;

/**
 * Compares the options on the same rows: one row per criterion with a filled, half, or empty
 * ball, then effort in a word and what undoing the option would take.
 */
export function renderComparisonMatrix(decision: Decision): SafeHtml {
  const { options } = decision;
  /** When every option costs the same to undo, the ask already says so; the cells say only how. */
  const undoCostsDiffer = new Set(options.map((option) => option.reversal.cost)).size > 1;

  return html`
    <div class="matrix__scroll">
      <table class="matrix">
        <thead>
          <tr>
            <td></td>
            ${options.map(
              (option) => html`
                <th scope="col" class="${preferenceClass(decision, option)}" data-option="${option.key}">
                  ${optionKey(option.key)} ${option.name} ${preferenceTag(decision, option)}
                  <small>${option.summary}</small>
                </th>`,
            )}
          </tr>
        </thead>
        <tbody>
          ${decision.criteria.map(
            (criterion) => html`
              <tr>
                <th scope="row">${criterion.label}</th>
                ${options.map((option) => {
                  const rating = option.ratings.find((entry) => entry.criterion === criterion.id);
                  return html`
                    <td class="${preferenceClass(decision, option)}" data-option="${option.key}">
                      ${
                        rating !== undefined &&
                        html`
                          <span class="ball ball--${rating.rating}" role="img"
                            aria-label="${RATING_MEANING[rating.rating]}"></span>
                          ${rating.note !== undefined && html`<small>${rating.note}</small>`}`
                      }
                    </td>`;
                })}
              </tr>`,
          )}
          <tr class="matrix__divider">
            <th scope="row">Effort</th>
            ${options.map(
              (option) => html`
                <td class="${preferenceClass(decision, option)}" data-option="${option.key}">
                  ${option.effort}
                </td>`,
            )}
          </tr>
          <tr>
            <th scope="row">To undo later</th>
            ${options.map(
              (option) => html`
                <td class="${preferenceClass(decision, option)}" data-option="${option.key}">
                  ${
                    undoCostsDiffer
                      ? html`${reversalMeter(option.reversal.cost)} <small>${option.reversal.how}</small>`
                      : option.reversal.how
                  }
                </td>`,
            )}
          </tr>
        </tbody>
      </table>
      ${
        decision.criteria.length > 0 &&
        html`
          <p class="legend">
            <span class="ball ball--strong"></span> does well
            <span class="ball ball--fair"></span> partly
            <span class="ball ball--weak"></span> does poorly
          </p>`
      }
    </div>`;
}
