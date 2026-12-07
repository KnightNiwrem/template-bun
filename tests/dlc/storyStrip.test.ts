import { expect, test } from 'bun:test';
import { painsEndedBy, renderStory } from '../../src/dlc/board/storyStrip.ts';
import { storySchema } from '../../src/dlc/records.ts';

const today = storySchema.parse({
  says: 'Totals are retyped by hand every month',
  steps: [
    { id: 'open', who: 'Finance staff', kind: 'person', does: 'Open the invoices' },
    {
      id: 'retype',
      who: 'Finance staff',
      kind: 'person',
      does: 'Retype each total',
      hurts: 'By hand <every> month',
    },
    { id: 'receive', who: 'Accounting tool', kind: 'outside', does: 'Receives the totals' },
  ],
});
const withExport = storySchema.parse({
  says: 'One click replaces retyping',
  steps: [
    { id: 'export', who: 'Finance staff', kind: 'person', does: 'Click Export' },
    {
      id: 'stream',
      who: 'Invoice app',
      does: 'Streams the CSV',
      hurts: 'Large customers time out',
    },
    { id: 'receive', who: 'Accounting tool', kind: 'outside', does: 'Imports the file' },
  ],
});

/** Collapses layout whitespace so assertions can quote visible text. */
function visibleText(markup: string): string {
  return markup
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** The class of each step card, in order. */
function stepClasses(markup: string): string[] {
  return [...markup.matchAll(/<li class="(step[^"]*)">/g)].map((match) => match[1] ?? '');
}

test('a story leads with its point and tells who does what in order', () => {
  const markup = renderStory(today, 'Today').markup;

  expect(visibleText(markup)).toBe(
    'Today Totals are retyped by hand every month ' +
      'Finance staff Open the invoices ' +
      'Finance staff Retype each total ! By hand &lt;every&gt; month ' +
      'Accounting tool Receives the totals',
  );
  expect(stepClasses(markup)).toEqual([
    'step step--person',
    'step step--person step--hurts',
    'step step--outside',
  ]);
});

test('against a baseline, a story marks its new steps and lists the pain it ends', () => {
  const markup = renderStory(withExport, 'Option a', today).markup;

  expect(stepClasses(markup)).toEqual([
    'step step--person step--new',
    'step step--system step--new step--hurts',
    'step step--outside',
  ]);
  expect(visibleText(markup)).toContain('Finance staff New Click Export');
  expect(visibleText(markup)).toEndWith('✓ No more: Retype each total');
});

test('a story that keeps the painful step does not claim it is gone', () => {
  const markup = renderStory(today, 'Unchanged', today).markup;

  expect(markup).not.toContain('story__ended');
  expect(markup).not.toContain('step--new');
});

test('a story needs a point and at least two steps', () => {
  const [firstStep] = today.steps;

  expect(storySchema.safeParse({ steps: today.steps }).success).toBe(false);
  expect(
    storySchema.safeParse({ says: 'One step is not a story', steps: [firstStep] }).success,
  ).toBe(false);
});

test('a story can leave the ended pains for its caller to say once', () => {
  const markup = renderStory(withExport, 'Option a', today, false).markup;

  expect(markup).toContain('step--new');
  expect(markup).not.toContain('story__ended');
  expect(painsEndedBy(withExport, today)).toEqual(['Retype each total']);
  expect(painsEndedBy(today, today)).toEqual([]);
});
