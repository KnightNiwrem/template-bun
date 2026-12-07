import { proposedOption } from '../../decisionStanding.ts';
import type { Decision, DecisionOption, Sample } from '../../records.ts';
import { html, type SafeHtml } from '../safeHtml.ts';
import { optionKey } from '../scales.ts';
import { painsEndedBy, renderEndedPains, renderStory } from '../storyStrip.ts';

/**
 * Shows what each option looks like instead of describing it: the story of how things would go
 * under each option, set under the story of today, and sample tables of what would be produced.
 *
 * @param showsEveryStory false to open only the preferred option's story and fold the others
 *   away, for a choice whose stakes do not justify a screenful
 * @param drawsToday false when the reader has already been shown today's story elsewhere; the
 *   options are still compared against it
 */
export function renderOptionShowcase(
  decision: Decision,
  showsEveryStory = true,
  drawsToday = true,
): SafeHtml | false {
  const pictured = decision.options.filter((option) => option.picture !== undefined);
  const sampled = decision.options.filter((option) => option.sample !== undefined);
  if (pictured.length === 0 && sampled.length === 0 && decision.today === undefined) return false;

  return html`
    <div class="showcase">
      ${
        (pictured.length > 0 || (drawsToday && decision.today !== undefined)) &&
        renderStories(decision, pictured, showsEveryStory, drawsToday)
      }
      ${
        sampled.length > 0 &&
        html`
          <div class="samples">
            ${sampled.map((option) => renderSample(decision, option, option.sample))}
          </div>`
      }
    </div>`;
}

function renderStories(
  decision: Decision,
  pictured: readonly DecisionOption[],
  showsEveryStory: boolean,
  drawsToday: boolean,
): SafeHtml {
  const endedPainsByOption = pictured.map((option) =>
    option.picture === undefined ? [] : painsEndedBy(option.picture, decision.today),
  );
  const [firstEnded = []] = endedPainsByOption;
  const allEndTheSame =
    pictured.length > 1 &&
    firstEnded.length > 0 &&
    endedPainsByOption.every((ended) => ended.join('|') === firstEnded.join('|'));

  const renderOptionStory = (option: DecisionOption): SafeHtml => html`
    <div class="story-frame ${preferenceClass(decision, option)}" data-option="${option.key}">
      ${
        option.picture !== undefined &&
        renderStory(
          option.picture,
          html`${optionKey(option.key)} ${option.name} ${preferenceTag(decision, option)}`,
          decision.today,
          !allEndTheSame,
        )
      }
    </div>`;
  const isPreferred = (option: DecisionOption): boolean =>
    proposedOption(decision)?.key === option.key;
  const opened = showsEveryStory ? pictured : pictured.filter(isPreferred);
  const folded = showsEveryStory ? [] : pictured.filter((option) => !isPreferred(option));

  return html`
    <div class="stories">
      ${
        drawsToday &&
        decision.today !== undefined &&
        html`<div class="story-frame">${renderStory(decision.today, 'Today')}</div>`
      }
      ${allEndTheSame && renderEndedPains(firstEnded, 'No more, under any option')}
      ${opened.map(renderOptionStory)}
      ${
        folded.length > 0 &&
        html`
          <details class="fold">
            <summary>
              How it would go under the other
              ${folded.length === 1 ? 'option' : `${folded.length} options`}
            </summary>
            <div class="stories">${folded.map(renderOptionStory)}</div>
          </details>`
      }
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

/** Marks the option the user is steered towards: the recommendation, else the current choice. */
export function preferenceClass(decision: Decision, option: DecisionOption): string {
  return proposedOption(decision)?.key === option.key ? 'is-preferred' : '';
}

/** Names the option's standing: the choice in force, or the one recommended in its place. */
export function preferenceTag(decision: Decision, option: DecisionOption): SafeHtml | false {
  if (decision.chosen === option.key) return html`<span class="tag">Current choice</span>`;
  if (decision.recommended === option.key) return html`<span class="tag">Recommended</span>`;
  return false;
}
