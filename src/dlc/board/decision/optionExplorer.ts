import { proposedOption } from '../../decisionStanding.ts';
import type { Decision, DecisionOption } from '../../records.ts';
import { html, type SafeHtml } from '../safeHtml.ts';
import { optionKey, reversalMeter } from '../scales.ts';
import { renderStory } from '../storyStrip.ts';

/**
 * Lets the reader try each option of a decision. Picking an option shows how things would go
 * under it, what it would take, and the reply that chooses it; the same pick lights that option
 * up in the sample tables, the trade-off profile, and the risk grid drawn with it, so one choice
 * is followed through every view. The option proposed is picked to begin with.
 *
 * The picking is done with radio buttons and style rules alone, so the page needs no script.
 * Where a browser cannot follow the pick, every option's panel is shown one under the other.
 *
 * @param drawsToday false when the reader has already been shown today's story elsewhere; the
 *   options are still compared against it
 */
export function renderOptionExplorer(decision: Decision, drawsToday = true): SafeHtml {
  const proposed = proposedOption(decision) ?? decision.options[0];
  const sampled = decision.options.filter((option) => option.sample !== undefined);

  return html`
    <div class="explorer">
      <div class="explorer__tabs" role="radiogroup" aria-label="Options">
        ${decision.options.map(
          (option) => html`
            <label class="explorer__tab" data-option="${option.key}">
              <input type="radio" name="${decision.id}-option" value="${option.key}"
                ${option === proposed ? 'checked' : ''} />
              ${optionKey(option.key)} <span>${option.name}</span>
              ${preferenceTag(decision, option)}
            </label>`,
        )}
      </div>
      ${
        drawsToday &&
        decision.today !== undefined &&
        html`<div class="story-frame">${renderStory(decision.today, 'Today')}</div>`
      }
      ${decision.options.map((option) => renderPanel(decision, option, option === proposed))}
      ${
        sampled.length > 0 &&
        html`<div class="samples">${sampled.map((option) => renderSample(decision, option))}</div>`
      }
    </div>`;
}

/** What one option means: how it would go, why it is or is not proposed, and what it takes. */
function renderPanel(decision: Decision, option: DecisionOption, isProposed: boolean): SafeHtml {
  const reply = option.key === decision.chosen ? 'keep' : option.key;

  return html`
    <section class="explorer__panel" data-option="${option.key}">
      <h3 class="explorer__name">
        ${optionKey(option.key)} ${option.name} ${preferenceTag(decision, option)}
      </h3>
      <p class="lead">${option.summary}</p>
      ${
        isProposed &&
        decision.rationale !== undefined &&
        html`
          <p class="explorer__why">
            <strong>Why this one:</strong> ${decision.rationale}
            ${decision.confidence !== undefined && html`<span class="quiet">Confidence: ${decision.confidence}.</span>`}
          </p>`
      }
      ${
        option.picture !== undefined &&
        html`<div class="story-frame">${renderStory(option.picture, 'How it would go', decision.today)}</div>`
      }
      <dl class="explorer__facts">
        <div>
          <dt>Effort</dt>
          <dd>${option.effort}</dd>
        </div>
        <div>
          <dt>To undo it later</dt>
          <dd>${reversalMeter(option.reversal.cost)} <span>${option.reversal.how}</span></dd>
        </div>
        <div>
          <dt>To choose it, reply</dt>
          <dd><kbd>${decision.id} ${reply}</kbd></dd>
        </div>
      </dl>
    </section>`;
}

function renderSample(decision: Decision, option: DecisionOption): SafeHtml {
  const { sample } = option;
  if (sample === undefined) return html``;
  return html`
    <figure class="sample" data-option="${option.key}">
      <figcaption>${optionKey(option.key)} ${option.name} ${preferenceTag(decision, option)}</figcaption>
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

/** Names the option's standing: the choice in force, or the one recommended in its place. */
export function preferenceTag(decision: Decision, option: DecisionOption): SafeHtml | false {
  if (decision.chosen === option.key) return html`<span class="tag">Current choice</span>`;
  if (decision.recommended === option.key) return html`<span class="tag">Recommended</span>`;
  return false;
}
