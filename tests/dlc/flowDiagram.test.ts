import { expect, test } from 'bun:test';
import { layoutDiagramFamily, renderDiagram } from '../../src/dlc/board/graph/flowDiagram.ts';
import { diagramSchema } from '../../src/dlc/records.ts';

const today = diagramSchema.parse({
  nodes: [
    { id: 'staff', label: 'Finance staff', kind: 'actor' },
    { id: 'app', label: 'Invoice app' },
    { id: 'tool', label: 'Accounting <tool>', kind: 'external' },
  ],
  links: [
    { from: 'staff', to: 'app', label: 'views invoices' },
    { from: 'staff', to: 'tool', label: 'retypes totals', pain: true },
  ],
});
const withExport = diagramSchema.parse({
  nodes: [
    { id: 'staff', label: 'Finance staff', kind: 'actor' },
    { id: 'app', label: 'Invoice app' },
    { id: 'bucket', label: 'File bucket', kind: 'store' },
    { id: 'tool', label: 'Accounting <tool>', kind: 'external' },
  ],
  links: [
    { from: 'staff', to: 'app', label: 'requests export' },
    { from: 'app', to: 'bucket', label: 'writes file' },
    { from: 'bucket', to: 'tool' },
  ],
});

/** The class of the group that draws the node or link carrying `text`. */
function groupClassAround(markup: string, text: string): string {
  const groupStart = markup.lastIndexOf('<g class="', markup.indexOf(text));
  return markup.slice(groupStart + '<g class="'.length, markup.indexOf('"', groupStart + 10));
}

test('a family layout gives every node of every picture one place', () => {
  const layout = layoutDiagramFamily([today, withExport]);

  expect([...layout.nodesById.keys()].sort()).toEqual(['app', 'bucket', 'staff', 'tool']);
  expect(layout.links).toHaveLength(4);
});

test('a picture drawn alone marks only where the problem is felt', () => {
  const markup = renderDiagram(today, layoutDiagramFamily([today]), 'How it works today').markup;

  expect(markup).toContain('aria-label="How it works today"');
  expect(groupClassAround(markup, 'Finance staff')).toBe('node node--actor tone--plain');
  expect(groupClassAround(markup, 'retypes totals')).toBe('link tone--pain');
  expect(markup).toContain('>&lt;tool&gt;</tspan>');
  expect(markup).not.toMatch(/<g class="[^"]*tone--(added|removed)/);
});

test('a picture drawn against a baseline shows what is added and what goes away', () => {
  const layout = layoutDiagramFamily([today, withExport]);
  const markup = renderDiagram(withExport, layout, 'With export', today).markup;

  expect(groupClassAround(markup, 'File bucket')).toBe('node node--store tone--added');
  expect(groupClassAround(markup, 'writes file')).toBe('link tone--added');
  expect(groupClassAround(markup, 'Invoice app')).toBe('node node--step tone--plain');
  expect(groupClassAround(markup, 'requests export')).toBe('link tone--plain');
  expect(markup).toContain('<g class="link tone--removed">');
  expect(markup).not.toContain('retypes totals');
});

test('pictures of one family share a width, so a node sits in the same place in each', () => {
  const layout = layoutDiagramFamily([today, withExport]);
  const first = renderDiagram(today, layout, 'today').markup;
  const second = renderDiagram(withExport, layout, 'with export', today).markup;
  const widthOf = (markup: string) => markup.match(/viewBox="0 \d+ (\d+) \d+"/)?.[1];
  const staffBox = (markup: string) => markup.match(/<rect class="shape"[^>]+rx="16\.5"/)?.[0];

  expect(widthOf(first)).toBeDefined();
  expect(widthOf(first)).toBe(widthOf(second));
  expect(staffBox(first)).toBeDefined();
  expect(staffBox(first)).toBe(staffBox(second));
});

test('a picture keeps only the band of the family frame it draws in', () => {
  const layout = layoutDiagramFamily([today, withExport]);
  const heightOf = (markup: string) => Number(markup.match(/ height="(\d+)"/)?.[1]);
  const alone = renderDiagram(today, layoutDiagramFamily([today]), 'today').markup;
  const inFamily = renderDiagram(today, layout, 'today').markup;

  expect(heightOf(inFamily)).toBeLessThanOrEqual(layout.height);
  expect(heightOf(inFamily)).toBeLessThanOrEqual(heightOf(alone) + 24);
});
