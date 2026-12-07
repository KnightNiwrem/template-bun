import { REVIEW_BUDGET } from '../../reviewBudget.ts';
import type { Board, PlanStep } from '../boardModel.ts';
import { html, type SafeHtml } from '../safeHtml.ts';
import {
  type GraphLayout,
  type GraphNode,
  layoutGraph,
  type PlacedNode,
  smoothPath,
  wrapLabel,
} from './graphLayout.ts';

/**
 * Draws the plan as a flowchart: a box per slice with its size against the review budget and its
 * risk, arrows for what must merge first, a diamond for each unanswered decision in front of the
 * slices that wait on it, and a lock on each slice whose merge makes a decision harder to change.
 */

const SLICE_WIDTH = 168;
const SLICE_HEIGHT = 74;
const GATE_SIZE = 62;
const TITLE_LINE_LENGTH = 24;
const BAR_INSET = 10;
/** The size bar runs a little past the red flag so that oversized slices visibly overshoot it. */
const BAR_FULL_LINES = 1200;
/** Plans longer than this run downwards, so the page scrolls instead of the diagram. */
const LONGEST_SIDEWAYS_PLAN = 6;

const RISK_FILLED_DOTS = { low: 1, medium: 2, high: 3 } as const;

export function renderPlanGraph(board: Board): SafeHtml {
  const gateIds = [...new Set(board.plan.flatMap((step) => step.blockedByDecisionIds))];
  const sliceIds = new Set(board.plan.map((step) => step.slice.id));

  const nodes: GraphNode[] = [
    ...board.plan.map((step) => ({
      id: step.slice.id,
      lines: wrapLabel(step.slice.title, TITLE_LINE_LENGTH).slice(0, 2),
      width: SLICE_WIDTH,
      height: SLICE_HEIGHT,
    })),
    ...gateIds.map((id) => ({ id, lines: [id], width: GATE_SIZE, height: GATE_SIZE })),
  ];
  const dependencyLinks = board.plan.flatMap((step) =>
    step.slice.dependsOn
      .filter((id) => sliceIds.has(id))
      .map((id) => ({ from: id, to: step.slice.id })),
  );
  const gateLinks = board.plan.flatMap((step) =>
    step.blockedByDecisionIds.map((id) => ({ from: id, to: step.slice.id })),
  );
  const flows = board.plan.length > LONGEST_SIDEWAYS_PLAN ? 'down' : 'right';
  const layout = layoutGraph(nodes, [...dependencyLinks, ...gateLinks], flows);

  return html`
    <svg class="diagram plan-graph" viewBox="0 0 ${layout.width} ${layout.height}"
      width="${layout.width}" height="${layout.height}" role="img"
      aria-label="The slices in the order they can merge">
      <defs>
        <marker id="plan-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7"
          markerHeight="7" orient="auto-start-reverse">
          <path class="arrowhead" d="M0,0 L10,5 L0,10 z" />
        </marker>
      </defs>
      ${dependencyLinks.map((link) => renderLink(layout, link, 'plan-link'))}
      ${gateLinks.map((link) => renderLink(layout, link, 'plan-link plan-link--waits'))}
      ${gateIds.map((id) => renderGate(layout.nodesById.get(id)))}
      ${board.plan.map((step) => renderSlice(step, layout.nodesById.get(step.slice.id)))}
    </svg>`;
}

function renderLink(
  layout: GraphLayout,
  link: { from: string; to: string },
  className: string,
): SafeHtml | false {
  const placed = layout.links.find(
    (candidate) => candidate.from === link.from && candidate.to === link.to,
  );
  if (placed === undefined) return false;
  return html`<path class="${className}" d="${smoothPath(placed.points)}" marker-end="url(#plan-arrow)" />`;
}

/** An unanswered decision, drawn as a diamond in front of the slices that wait on it. */
function renderGate(node: PlacedNode | undefined): SafeHtml | false {
  if (node === undefined) return false;
  const half = node.width / 2;
  const corners = `${node.x},${node.y - half} ${node.x + half},${node.y} ${node.x},${node.y + half} ${node.x - half},${node.y}`;

  return html`
    <a href="#${node.id}" class="plan-gate">
      <polygon points="${corners}" />
      <text x="${node.x}" y="${node.y + 1}">${node.id}</text>
      <text class="plan-gate__mark" x="${node.x}" y="${node.y + 14}">your call</text>
    </a>`;
}

function renderSlice(step: PlanStep, node: PlacedNode | undefined): SafeHtml | false {
  if (node === undefined) return false;
  const { slice } = step;
  const left = node.x - node.width / 2;
  const top = node.y - node.height / 2;
  const barWidth = node.width - BAR_INSET * 2;
  const barTop = top + node.height - 16;
  const barShare = (lines: number): number => Math.min(1, lines / BAR_FULL_LINES);
  const isWaiting = step.blockedByDecisionIds.length > 0;

  return html`
    <g class="plan-slice plan-slice--${slice.status} load--${step.reviewLoad} ${isWaiting ? 'is-waiting' : ''}">
      <title>${slice.outcome}</title>
      <rect class="shape" x="${left}" y="${top}" width="${node.width}" height="${node.height}" rx="8" />
      <text class="plan-slice__id" x="${left + BAR_INSET}" y="${top + 17}">${slice.id}</text>
      <text class="plan-slice__status" x="${left + BAR_INSET + 42}" y="${top + 17}">${slice.status}</text>
      ${[0, 1, 2].map(
        (
          dot,
        ) => html`<circle class="plan-slice__risk ${dot < RISK_FILLED_DOTS[slice.risk] ? 'is-filled' : ''}"
          cx="${left + node.width - BAR_INSET - 4 - (2 - dot) * 10}" cy="${top + 13}" r="3.5" />`,
      )}
      <text class="plan-slice__title" x="${left + BAR_INSET}" y="${top + 34}">
        ${node.lines.map(
          (line, index) =>
            html`<tspan x="${left + BAR_INSET}" dy="${index === 0 ? 0 : 13}">${line}</tspan>`,
        )}
      </text>
      <rect class="plan-slice__track" x="${left + BAR_INSET}" y="${barTop}" width="${barWidth}" height="6" rx="3" />
      <rect class="plan-slice__fill" x="${left + BAR_INSET}" y="${barTop}"
        width="${barWidth * barShare(slice.estimatedLines)}" height="6" rx="3" />
      ${[REVIEW_BUDGET.yellowFlagAboveLines, REVIEW_BUDGET.redFlagAboveLines].map(
        (lines) => html`<path class="plan-slice__flag"
          d="M${left + BAR_INSET + barWidth * barShare(lines)},${barTop - 3} v12" />`,
      )}
      ${
        step.hardeningDecisions.length > 0 &&
        html`
          <g class="plan-slice__lock">
            <title>Merging this makes ${step.hardeningDecisions.map((decision) => decision.id).join(', ')} harder to change</title>
            <circle cx="${left + node.width}" cy="${top}" r="10" />
            <rect x="${left + node.width - 4.5}" y="${top - 1.5}" width="9" height="6.5" rx="1" />
            <path d="M${left + node.width - 2.6},${top - 1.5} v-2 a2.6,2.6 0 0 1 5.2,0 v2" />
          </g>`
      }
    </g>`;
}
