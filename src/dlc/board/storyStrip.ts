import type { Story } from '../records.ts';
import { html, type SafeHtml } from './safeHtml.ts';

type Step = Story['steps'][number];

const KIND_ICON: Record<Step['kind'], SafeHtml> = {
  person: html`<circle cx="8" cy="5" r="3" /><path d="M2.5 14c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5" />`,
  system: html`<rect x="2" y="3" width="12" height="9" rx="1.5" /><path d="M5.5 14.5h5" />`,
  outside: html`<path d="M9 3h4v4M13 3 7.5 8.5M11 9.5V13H3V5h3.5" />`,
};

/** What each painful step of `baseline` did, for the steps that `story` no longer has. */
export function painsEndedBy(story: Story, baseline: Story | undefined): string[] {
  const storyIds = new Set(story.steps.map((step) => step.id));
  return (baseline?.steps ?? [])
    .filter((step) => step.hurts !== undefined && !storyIds.has(step.id))
    .map((step) => step.does);
}

/**
 * Draws a story as a strip read left to right: one card per step saying who does what, an arrow
 * between cards, and the reason written on any step that hurts. Its headline is the point the
 * story makes.
 *
 * With a `baseline`, steps the baseline lacks are marked as new, and each painful baseline step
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
  const baselineIds = new Set(baseline?.steps.map((step) => step.id));
  const endedPains = listsEndedPains ? painsEndedBy(story, baseline) : [];

  return html`
    <figure class="story">
      <figcaption class="story__head">
        <span class="story__label">${label}</span>
        <strong class="story__says">${story.says}</strong>
      </figcaption>
      <ol class="steps">
        ${story.steps.map((step) =>
          renderStep(step, baseline !== undefined && !baselineIds.has(step.id)),
        )}
      </ol>
      ${endedPains.length > 0 && renderEndedPains(endedPains)}
    </figure>`;
}

/** The pains a story or a set of stories does away with, each named by what the step did. */
export function renderEndedPains(endedPains: readonly string[], lead = 'No more'): SafeHtml {
  return html`
    <ul class="story__ended">
      ${endedPains.map(
        (pain) =>
          html`<li><span class="mark mark--good" aria-hidden="true">✓</span> ${lead}: ${pain}</li>`,
      )}
    </ul>`;
}

function renderStep(step: Step, isNew: boolean): SafeHtml {
  const classes = [
    'step',
    `step--${step.kind}`,
    isNew ? 'step--new' : '',
    step.hurts === undefined ? '' : 'step--hurts',
  ];

  return html`
    <li class="${classes.filter((name) => name !== '').join(' ')}">
      <span class="step__who">
        <svg viewBox="0 0 16 16" aria-hidden="true">${KIND_ICON[step.kind]}</svg>
        ${step.who} ${isNew && html`<span class="step__new">New</span>`}
      </span>
      <span class="step__does">${step.does}</span>
      ${
        step.hurts !== undefined &&
        html`
          <span class="step__hurts">
            <span class="mark mark--bad" aria-hidden="true">!</span> ${step.hurts}
          </span>`
      }
    </li>`;
}
