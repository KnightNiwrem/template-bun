import type { Story } from '../records.ts';
import { lanesOf, renderFlowDiagram } from './flowDiagram.ts';
import { html, type SafeHtml } from './safeHtml.ts';

/** What each painful step of `baseline` did, for the steps that `story` no longer has. */
export function painsEndedBy(story: Story, baseline: Story | undefined): string[] {
  const storyIds = new Set(story.steps.map((step) => step.id));
  return (baseline?.steps ?? [])
    .filter((step) => step.hurts !== undefined && !storyIds.has(step.id))
    .map((step) => step.does);
}

/**
 * Draws a story under its headline, which is the point the story makes: a swimlane flow of who
 * does what, in order.
 *
 * With a `baseline`, steps the baseline lacks are marked as new, an actor of the baseline who no
 * longer takes part keeps an empty lane so their absence is seen, and each painful baseline step
 * that this story no longer has is listed underneath, unless `listsEndedPains` is false because
 * the caller says it once for several stories.
 *
 * @param label what the story is a picture of, such as "Today" or an option's name
 */
export function renderStory(
  story: Story,
  label: SafeHtml | string,
  baseline?: Story,
  listsEndedPains = true,
): SafeHtml {
  const endedPains = listsEndedPains ? painsEndedBy(story, baseline) : [];

  return html`
    <figure class="story">
      <figcaption class="story__head">
        <span class="story__label ${typeof label === 'string' ? 'story__label--stage' : ''}">${label}</span>
        <strong class="story__says">${story.says}</strong>
      </figcaption>
      ${renderFlowDiagram(story, baseline, lanesOf(story, baseline))}
      ${endedPains.length > 0 && renderEndedPains(endedPains)}
    </figure>`;
}

/** The pains a story or a set of stories does away with, each named by what the step did. */
export function renderEndedPains(endedPains: readonly string[], lead = 'No more'): SafeHtml {
  return html`
    <p class="story__ended">
      <span class="mark mark--good" aria-hidden="true">✓</span> ${lead}:
      ${endedPains.map((pain) => html`<span class="story__pain">${pain}</span>`)}
    </p>`;
}
