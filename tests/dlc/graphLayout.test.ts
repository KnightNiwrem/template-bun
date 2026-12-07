import { expect, test } from 'bun:test';
import {
  layoutGraph,
  sizeNode,
  smoothPath,
  wrapLabel,
} from '../../src/dlc/board/graph/graphLayout.ts';

test('wrapLabel breaks at spaces and never splits a word', () => {
  expect(wrapLabel('Export endpoint behind a flag', 16)).toEqual([
    'Export endpoint',
    'behind a flag',
  ]);
  expect(wrapLabel('Short', 16)).toEqual(['Short']);
  expect(wrapLabel('Incomprehensibilities galore', 10)).toEqual([
    'Incomprehensibilities',
    'galore',
  ]);
});

test('sizeNode grows with the longest line and the number of lines', () => {
  const short = sizeNode('a', ['Hi']);
  const long = sizeNode('b', ['A considerably longer line', 'second']);

  expect(short.width).toBe(64);
  expect(long.width).toBeGreaterThan(short.width);
  expect(long.height).toBe(short.height + 15);
});

test('layoutGraph places linked nodes along the flow direction without overlap', () => {
  const nodes = ['a', 'b', 'c'].map((id) => sizeNode(id, [id]));
  const links = [
    { from: 'a', to: 'b', label: 'then' },
    { from: 'a', to: 'c' },
  ];

  const rightward = layoutGraph(nodes, links, 'right');
  const downward = layoutGraph(nodes, links, 'down');
  const at = (layout: typeof rightward, id: string) => {
    const node = layout.nodesById.get(id);
    if (node === undefined) throw new Error(`no node ${id}`);
    return node;
  };

  expect(at(rightward, 'b').x).toBeGreaterThan(at(rightward, 'a').x + 64);
  expect(at(rightward, 'b').x).toBe(at(rightward, 'c').x);
  expect(Math.abs(at(rightward, 'b').y - at(rightward, 'c').y)).toBeGreaterThanOrEqual(33);
  expect(at(downward, 'b').y).toBeGreaterThan(at(downward, 'a').y + 33);
  expect(rightward.width).toBeGreaterThan(at(rightward, 'b').x);

  const [labelled, unlabelled] = rightward.links;
  expect(labelled?.labelAt).toBeDefined();
  expect(unlabelled?.labelAt).toBeUndefined();
  expect(labelled?.points.length).toBeGreaterThanOrEqual(2);
});

test('smoothPath starts at the first point and ends at the last', () => {
  const straight = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
  ];
  const bent = [...straight, { x: 20, y: 10.26 }, { x: 30, y: 10 }];

  expect(smoothPath([])).toBe('');
  expect(smoothPath(straight)).toBe('M0,0 L10,0');
  expect(smoothPath(bent)).toBe('M0,0 Q10,0 15,5.1 Q20,10.3 30,10');
});
