import { Graph, layout } from '@dagrejs/dagre';

/**
 * Places boxes and the arrows between them so that arrows run in one direction and boxes do not
 * overlap. Sizes are estimated from label text, because nothing measures text when the board is
 * generated.
 */

export type Point = { x: number; y: number };

export type GraphNode = {
  id: string;
  /** The label, already wrapped into lines. */
  lines: string[];
  width: number;
  height: number;
};

export type GraphLink = { from: string; to: string; label?: string };

/** A node with the position of its centre. */
export type PlacedNode = GraphNode & Point;

export type PlacedLink = GraphLink & {
  /** The route of the arrow, from the edge of one box to the edge of the other. */
  points: Point[];
  /** Where the centre of the label goes; present when the link has a label. */
  labelAt?: Point;
};

export type GraphLayout = {
  width: number;
  height: number;
  nodesById: Map<string, PlacedNode>;
  links: PlacedLink[];
};

const LABEL_FONT_PIXELS = 12;
/** Average width of a character at the label font size, in a humanist sans-serif face. */
const AVERAGE_CHARACTER_PIXELS = 6.6;
const LINE_HEIGHT_PIXELS = 15;

export function estimateTextWidth(text: string): number {
  return text.length * AVERAGE_CHARACTER_PIXELS;
}

/** Breaks a label into lines of at most `maxLineLength` characters, at spaces where possible. */
export function wrapLabel(label: string, maxLineLength: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of label.split(/\s+/)) {
    if (line !== '' && line.length + 1 + word.length > maxLineLength) {
      lines.push(line);
      line = word;
    } else {
      line = line === '' ? word : `${line} ${word}`;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

/** Sizes a box to hold `lines` with padding; `minimumWidth` keeps short labels from looking cramped. */
export function sizeNode(id: string, lines: string[], minimumWidth = 64): GraphNode {
  const widestLine = Math.max(...lines.map(estimateTextWidth), 0);
  return {
    id,
    lines,
    width: Math.max(minimumWidth, Math.ceil(widestLine) + 24),
    height: lines.length * LINE_HEIGHT_PIXELS + 18,
  };
}

export function layoutGraph(
  nodes: readonly GraphNode[],
  links: readonly GraphLink[],
  flows: 'right' | 'down',
): GraphLayout {
  const graph = new Graph();
  graph.setGraph({
    rankdir: flows === 'right' ? 'LR' : 'TB',
    nodesep: 18,
    ranksep: 46,
    edgesep: 14,
    marginx: 8,
    marginy: 8,
  });
  for (const node of nodes) graph.setNode(node.id, { width: node.width, height: node.height });
  for (const link of links) {
    const labelSize =
      link.label === undefined
        ? {}
        : {
            width: estimateTextWidth(link.label) + 10,
            height: LABEL_FONT_PIXELS + 4,
            labelpos: 'c',
          };
    graph.setEdge(link.from, link.to, labelSize);
  }
  layout(graph);

  const nodesById = new Map<string, PlacedNode>();
  for (const node of nodes) {
    const placed = graph.node(node.id);
    nodesById.set(node.id, { ...node, x: placed.x, y: placed.y });
  }
  const placedLinks = links.map((link): PlacedLink => {
    const placed = graph.edge(link.from, link.to);
    const hasLabelPosition =
      link.label !== undefined && placed.x !== undefined && placed.y !== undefined;
    return {
      ...link,
      points: placed.points ?? [],
      labelAt: hasLabelPosition ? { x: placed.x, y: placed.y } : undefined,
    };
  });
  const { width = 0, height = 0 } = graph.graph();
  return { width: Math.ceil(width), height: Math.ceil(height), nodesById, links: placedLinks };
}

/** Draws a smooth SVG path through `points`, rounding the corners of the route. */
export function smoothPath(points: readonly Point[]): string {
  const [first, ...rest] = points;
  if (first === undefined) return '';
  const coordinates = (point: Point): string => `${round(point.x)},${round(point.y)}`;

  let path = `M${coordinates(first)}`;
  for (let index = 0; index < rest.length - 1; index += 1) {
    const corner = rest[index];
    const next = rest[index + 1];
    if (corner === undefined || next === undefined) break;
    const isLastCorner = index === rest.length - 2;
    const end = isLastCorner ? next : { x: (corner.x + next.x) / 2, y: (corner.y + next.y) / 2 };
    path += ` Q${coordinates(corner)} ${coordinates(end)}`;
  }
  const only = rest.length === 1 ? rest[0] : undefined;
  if (only !== undefined) path += ` L${coordinates(only)}`;
  return path;
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}
