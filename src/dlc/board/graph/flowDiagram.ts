import type { Diagram } from '../../records.ts';
import { html, type SafeHtml } from '../safeHtml.ts';
import {
  type GraphLayout,
  layoutGraph,
  type PlacedNode,
  sizeNode,
  smoothPath,
  wrapLabel,
} from './graphLayout.ts';

/**
 * Draws the boxes-and-arrows pictures held in records. Pictures that belong together, such as
 * today and each option of one decision, are laid out as one family so that a node keeps its
 * horizontal place in every picture and the eye can compare them down the stack.
 */

type DiagramNode = Diagram['nodes'][number];
type DiagramLink = Diagram['links'][number];

/** How an element stands relative to the baseline picture. */
type Tone = 'plain' | 'added' | 'removed' | 'pain';

const NODE_LABEL_LINE_LENGTH = 16;
const LINE_HEIGHT_PIXELS = 15;

const linkKey = (link: { from: string; to: string }): string => `${link.from}>${link.to}`;

/** Lays out every node and link that appears in any of `diagrams`, in the first one's direction. */
export function layoutDiagramFamily(diagrams: readonly Diagram[]): GraphLayout {
  const longestLabelByNodeId = new Map<string, string>();
  const linksByKey = new Map<string, { from: string; to: string; label?: string }>();

  for (const diagram of diagrams) {
    for (const node of diagram.nodes) {
      const known = longestLabelByNodeId.get(node.id) ?? '';
      if (node.label.length > known.length) longestLabelByNodeId.set(node.id, node.label);
    }
    for (const link of diagram.links) {
      const known = linksByKey.get(linkKey(link));
      if (known === undefined || (link.label ?? '').length > (known.label ?? '').length) {
        linksByKey.set(linkKey(link), { from: link.from, to: link.to, label: link.label });
      }
    }
  }

  const nodes = [...longestLabelByNodeId].map(([id, label]) =>
    sizeNode(id, wrapLabel(label, NODE_LABEL_LINE_LENGTH)),
  );
  const drawableLinks = [...linksByKey.values()].filter(
    (link) => longestLabelByNodeId.has(link.from) && longestLabelByNodeId.has(link.to),
  );
  return layoutGraph(nodes, drawableLinks, diagrams[0]?.flows ?? 'right');
}

/**
 * Renders `diagram` inside the family `layout`. With a `baseline`, elements the baseline lacks
 * are drawn as added, and elements only the baseline has are drawn as removed ghosts.
 */
export function renderDiagram(
  diagram: Diagram,
  layout: GraphLayout,
  description: string,
  baseline?: Diagram,
): SafeHtml {
  const nodeIds = new Set(diagram.nodes.map((node) => node.id));
  const linkKeys = new Set(diagram.links.map(linkKey));
  const baselineNodeIds = new Set(baseline?.nodes.map((node) => node.id));
  const baselineLinkKeys = new Set(baseline?.links.map(linkKey));

  const toneOf = (isPain: boolean, isInBaseline: boolean): Tone => {
    if (isPain) return 'pain';
    return baseline !== undefined && !isInBaseline ? 'added' : 'plain';
  };
  const removedNodes = (baseline?.nodes ?? []).filter((node) => !nodeIds.has(node.id));
  const removedLinks = (baseline?.links ?? []).filter((link) => !linkKeys.has(linkKey(link)));

  const drawnNodeIds = [...diagram.nodes, ...removedNodes].map((node) => node.id);
  const drawnLinkKeys = new Set([...diagram.links, ...removedLinks].map(linkKey));
  const band = verticalBand(layout, drawnNodeIds, drawnLinkKeys);

  return html`
    <svg class="diagram" viewBox="0 ${band.top} ${layout.width} ${band.height}" width="${layout.width}"
      height="${band.height}" role="img" aria-label="${description}">
      ${ARROWHEADS}
      ${removedLinks.map((link) => renderLink(link, 'removed', layout))}
      ${diagram.links.map((link) =>
        renderLink(link, toneOf(link.pain, baselineLinkKeys.has(linkKey(link))), layout),
      )}
      ${removedNodes.map((node) => renderNode(node, 'removed', layout))}
      ${diagram.nodes.map((node) =>
        renderNode(node, toneOf(node.pain, baselineNodeIds.has(node.id)), layout),
      )}
    </svg>`;
}

const BAND_MARGIN_PIXELS = 12;

/**
 * The horizontal band of the family frame that this picture actually draws in. Pictures are
 * stacked one above another, so each keeps the frame's full width, which is what lines nodes up,
 * and drops the empty rows above and below its own elements.
 */
function verticalBand(
  layout: GraphLayout,
  drawnNodeIds: readonly string[],
  drawnLinkKeys: ReadonlySet<string>,
): { top: number; height: number } {
  const extents = [
    ...drawnNodeIds.flatMap((id) => {
      const node = layout.nodesById.get(id);
      return node === undefined ? [] : [node.y - node.height / 2, node.y + node.height / 2];
    }),
    ...layout.links
      .filter((link) => drawnLinkKeys.has(linkKey(link)))
      .flatMap((link) => link.points.map((point) => point.y)),
  ];
  if (extents.length === 0) return { top: 0, height: layout.height };

  const top = Math.max(0, Math.floor(Math.min(...extents) - BAND_MARGIN_PIXELS));
  const bottom = Math.min(layout.height, Math.ceil(Math.max(...extents) + BAND_MARGIN_PIXELS));
  return { top, height: bottom - top };
}

const TONES: readonly Tone[] = ['plain', 'added', 'removed', 'pain'];

const ARROWHEADS = html`
  <defs>
    ${TONES.map(
      (tone) => html`
        <marker id="arrow-${tone}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7"
          markerHeight="7" orient="auto-start-reverse">
          <path class="arrowhead tone--${tone}" d="M0,0 L10,5 L0,10 z" />
        </marker>`,
    )}
  </defs>`;

function renderLink(link: DiagramLink, tone: Tone, layout: GraphLayout): SafeHtml | false {
  const placed = layout.links.find((candidate) => linkKey(candidate) === linkKey(link));
  if (placed === undefined) return false;

  return html`
    <g class="link tone--${tone}">
      <path d="${smoothPath(placed.points)}" marker-end="url(#arrow-${tone})" />
      ${
        tone !== 'removed' &&
        link.label !== undefined &&
        placed.labelAt !== undefined &&
        html`<text x="${placed.labelAt.x}" y="${placed.labelAt.y + 4}">${link.label}</text>`
      }
    </g>`;
}

function renderNode(node: DiagramNode, tone: Tone, layout: GraphLayout): SafeHtml | false {
  const placed = layout.nodesById.get(node.id);
  if (placed === undefined) return false;
  const lines = wrapLabel(node.label, NODE_LABEL_LINE_LENGTH);
  const firstBaseline = placed.y - ((lines.length - 1) * LINE_HEIGHT_PIXELS) / 2 + 4;

  return html`
    <g class="node node--${node.kind} tone--${tone}">
      ${renderShape(node.kind, placed)}
      <text x="${placed.x}" y="${firstBaseline}">
        ${lines.map(
          (line, index) =>
            html`<tspan x="${placed.x}" dy="${index === 0 ? 0 : LINE_HEIGHT_PIXELS}">${line}</tspan>`,
        )}
      </text>
      ${
        tone === 'pain' &&
        html`
          <g class="pain-mark">
            <circle cx="${placed.x + placed.width / 2 - 2}" cy="${placed.y - placed.height / 2 + 2}" r="8" />
            <text x="${placed.x + placed.width / 2 - 2}" y="${placed.y - placed.height / 2 + 6}">!</text>
          </g>`
      }
    </g>`;
}

/** A person or team is a pill, a store is a cylinder, and steps and outside systems are boxes. */
function renderShape(kind: DiagramNode['kind'], node: PlacedNode): SafeHtml {
  const left = node.x - node.width / 2;
  const top = node.y - node.height / 2;

  if (kind === 'store') {
    const lid = 5;
    const halfWidth = node.width / 2;
    const right = left + node.width;
    const bottom = top + node.height;
    return html`
      <path class="shape" d="M${left},${top + lid} A${halfWidth},${lid} 0 0 1 ${right},${top + lid}
        V${bottom - lid} A${halfWidth},${lid} 0 0 1 ${left},${bottom - lid} Z" />
      <path class="shape shape--lid" d="M${left},${top + lid} A${halfWidth},${lid} 0 0 0 ${right},${top + lid}" />`;
  }
  const cornerRadius = kind === 'actor' ? node.height / 2 : 6;
  return html`<rect class="shape" x="${left}" y="${top}" width="${node.width}" height="${node.height}"
    rx="${cornerRadius}" />`;
}
