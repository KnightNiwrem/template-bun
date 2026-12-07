import { expect, test } from 'bun:test';
import { lanesOf, renderFlowDiagram } from '../../src/dlc/board/flowDiagram.ts';
import { painsEndedBy, renderStory } from '../../src/dlc/board/storyStrip.ts';
import { wrapText } from '../../src/dlc/board/svgText.ts';
import { visibleText } from './briefingText.ts';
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

/** The classes of each drawn step, in order, without the shared prefix. */
function stepClasses(markup: string): string[] {
  return [...markup.matchAll(/<g class="flow__node ([^"]*)">/g)].map((match) => match[1] ?? '');
}

test('a flow gives each actor one lane, in order of first appearance', () => {
  expect(lanesOf(today).map((lane) => lane.who)).toEqual(['Finance staff', 'Accounting tool']);
  expect(lanesOf(withExport, today).map((lane) => lane.who)).toEqual([
    'Finance staff',
    'Invoice app',
    'Accounting tool',
  ]);
});

test('a flow draws who does what in order, with the reason written on a step that hurts', () => {
  const markup = renderFlowDiagram(today).markup;

  expect(visibleText(markup)).toBe(
    'Finance staff Accounting tool Open the invoices Retype each total ! By hand <every> month Receives the totals',
  );
  expect(stepClasses(markup)).toEqual([
    'flow__node--person',
    'flow__node--person flow__node--hurts',
    'flow__node--outside',
  ]);
  expect(markup.match(/class="flow__line"/g)).toHaveLength(2);
  expect(markup).toContain(
    'aria-label="Finance staff: Open the invoices. Then Finance staff: Retype each total (By hand &lt;every&gt; month). Then Accounting tool: Receives the totals"',
  );
});

test('against a baseline, a flow marks new steps and keeps an empty lane for an actor who is gone', () => {
  const withoutTool = storySchema.parse({
    says: 'Finance exports and is done',
    steps: [
      { id: 'open', who: 'Finance staff', kind: 'person', does: 'Open the invoices' },
      { id: 'export', who: 'Finance staff', kind: 'person', does: 'Click Export' },
    ],
  });
  const markup = renderFlowDiagram(withoutTool, today, lanesOf(withoutTool, today)).markup;

  expect(stepClasses(markup)).toEqual(['flow__node--person', 'flow__node--person flow__node--new']);
  expect(markup.match(/>NEW</g)).toHaveLength(1);
  expect(markup.match(/class="flow__lane flow__lane--empty"/g)).toHaveLength(1);
});

test('a dot travels the flow and stays at each step that hurts', () => {
  const markup = renderFlowDiagram(withExport).markup;
  const keyTimes = /<animateMotion[^>]*keyTimes="([^"]*)"/.exec(markup)?.[1]?.split(';') ?? [];
  const keyPoints = /<animateMotion[^>]*keyPoints="([^"]*)"/.exec(markup)?.[1]?.split(';') ?? [];

  expect(markup.match(/<circle class="flow__token"/g)).toHaveLength(1);
  expect(markup.match(/class="flow__stuck"/g)).toHaveLength(1);
  expect(keyTimes).toHaveLength(keyPoints.length);
  expect(keyTimes.at(0)).toBe('0.0000');
  expect(keyTimes.at(-1)).toBe('1.0000');
  expect(keyTimes.map(Number)).toEqual(
    [...keyTimes.map(Number)].sort((left, right) => left - right),
  );
  expect(keyPoints.at(-1)).toBe('1.0000');
});

test('a flow of one step has nothing to travel', () => {
  const single = storySchema.parse({
    says: 'One step',
    steps: [
      { id: 'open', who: 'Finance staff', kind: 'person', does: 'Open the invoices' },
      { id: 'close', who: 'Finance staff', kind: 'person', does: 'Close them' },
    ],
  });
  const oneStep = { ...single, steps: single.steps.slice(0, 1) };

  expect(renderFlowDiagram(oneStep).markup).not.toContain('flow__token');
});

test('labels wrap at spaces, and a long word keeps a line to itself', () => {
  expect(wrapText('Shows them on screen, one PDF each', 14)).toEqual([
    'Shows them on',
    'screen, one',
    'PDF each',
  ]);
  expect(wrapText('Reconciliation fails', 8)).toEqual(['Reconciliation', 'fails']);
});

test('a story leads with its point, then draws the flow', () => {
  const markup = renderStory(today, 'Today').markup;

  expect(visibleText(markup)).toStartWith(
    'Today Totals are retyped by hand every month Finance staff',
  );
  expect(markup).toContain('<svg class="flow"');
});

test('against a baseline, a story lists the pain it ends', () => {
  const markup = renderStory(withExport, 'Option a', today).markup;

  expect(painsEndedBy(withExport, today)).toEqual(['Retype each total']);
  expect(visibleText(markup)).toEndWith('✓ No more: Retype each total');
});

test('a story can leave the ended pains for its caller to say once', () => {
  const markup = renderStory(withExport, 'Option a', today, false).markup;

  expect(visibleText(markup)).not.toContain('No more');
});
