import type { Story } from '../records.ts';
import { html, type SafeHtml } from './safeHtml.ts';
import { charactersThatFit, svgTextLines, wrapText } from './svgText.ts';

type Step = Story['steps'][number];

/**
 * Draws a story as a swimlane flow: each actor is a lane, steps run left to right in the order
 * they happen, and a line follows the work from step to step, so every handoff between actors is
 * a line crossing lanes. A step that hurts is red with its reason written in it; a step that the
 * baseline lacks is blue and marked new.
 *
 * A dot travels the line to show the direction of the work. It moves on quickly from an ordinary
 * step and stays at a step that hurts while that step's outline pulses, so the place where work
 * gets stuck is seen as well as read.
 */

const LANE_LABEL_WIDTH = 148;
const WIDEST_COLUMN = 236;
const NARROWEST_COLUMN = 150;
/** The space between two steps, which the connecting line crosses. */
const CONNECTOR_GAP = 36;
const NODE_PADDING_X = 13;
const NODE_PADDING_Y = 12;
const LANE_PADDING_Y = 12;
const EMPTY_LANE_HEIGHT = 40;
const NEW_TAG_HEIGHT = 16;
const DOES_STYLE = { fontSizePx: 15, isBold: true } as const;
const DOES_LINE_HEIGHT = 19;
const HURTS_STYLE = { fontSizePx: 13 } as const;
const HURTS_LINE_HEIGHT = 17;
const HURTS_GAP = 16;
const WHO_STYLE = { fontSizePx: 13.5, isBold: true } as const;
const WHO_LINE_HEIGHT = 17;

/** Seconds the travelling dot takes along a line, and how long it stays at each kind of step. */
const TRAVEL_SECONDS = 0.7;
const STAY_SECONDS = 0.35;
const STUCK_SECONDS = 2.2;
const REST_SECONDS = 1.4;

const KIND_ICON: Record<Step['kind'], SafeHtml> = {
  person: html`<circle cx="8" cy="5" r="3" /><path d="M2.5 14c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5" />`,
  system: html`<rect x="2" y="3" width="12" height="9" rx="1.5" /><path d="M5.5 14.5h5" />`,
  outside: html`<path d="M9 3h4v4M13 3 7.5 8.5M11 9.5V13H3V5h3.5" />`,
};

type Lane = { who: string; kind: Step['kind'] };

type PlacedStep = {
  step: Step;
  isNew: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  doesLines: string[];
  hurtsLines: string[];
};

/** The actors of the given stories in order of first appearance, each once. */
export function lanesOf(...stories: readonly (Story | undefined)[]): Lane[] {
  const lanes = new Map<string, Lane>();
  for (const story of stories) {
    for (const step of story?.steps ?? []) {
      if (!lanes.has(step.who)) lanes.set(step.who, { who: step.who, kind: step.kind });
    }
  }
  return [...lanes.values()];
}

/**
 * @param baseline the story this one is compared with; steps it lacks are drawn as new
 * @param lanes the lanes to draw, so that two flows drawn one above the other keep each actor in
 *   the same place; by default the story's own actors
 */
export function renderFlowDiagram(
  story: Story,
  baseline?: Story,
  lanes: readonly Lane[] = lanesOf(story),
): SafeHtml {
  const baselineIds = new Set(baseline?.steps.map((step) => step.id));
  const isNew = (step: Step): boolean => baseline !== undefined && !baselineIds.has(step.id);
  const columnWidth = Math.max(
    NARROWEST_COLUMN,
    Math.min(WIDEST_COLUMN, (1000 - LANE_LABEL_WIDTH) / story.steps.length),
  );
  const nodeWidth = columnWidth - CONNECTOR_GAP;
  const textWidth = nodeWidth - 2 * NODE_PADDING_X;

  const measured = story.steps.map((step) => {
    const doesLines = wrapText(step.does, charactersThatFit(textWidth, DOES_STYLE));
    const hurtsLines =
      step.hurts === undefined
        ? []
        : wrapText(step.hurts, charactersThatFit(textWidth - 12, HURTS_STYLE));
    const height =
      2 * NODE_PADDING_Y +
      (isNew(step) ? NEW_TAG_HEIGHT : 0) +
      doesLines.length * DOES_LINE_HEIGHT +
      (hurtsLines.length === 0 ? 0 : HURTS_GAP + hurtsLines.length * HURTS_LINE_HEIGHT);
    return { step, doesLines, hurtsLines, height };
  });

  const laneHeights = lanes.map((lane) => {
    const heights = measured
      .filter(({ step }) => step.who === lane.who)
      .map(({ height }) => height);
    return heights.length === 0 ? EMPTY_LANE_HEIGHT : Math.max(...heights) + 2 * LANE_PADDING_Y;
  });
  const laneTops = laneHeights.map((_, index) =>
    laneHeights.slice(0, index).reduce((sum, height) => sum + height, 0),
  );
  const totalHeight = laneHeights.reduce((sum, height) => sum + height, 0);
  const totalWidth = LANE_LABEL_WIDTH + story.steps.length * columnWidth;

  const placed: PlacedStep[] = measured.map(({ step, doesLines, hurtsLines, height }, index) => {
    const laneIndex = Math.max(
      0,
      lanes.findIndex((lane) => lane.who === step.who),
    );
    const laneTop = laneTops[laneIndex] ?? 0;
    const laneHeight = laneHeights[laneIndex] ?? height;
    return {
      step,
      isNew: isNew(step),
      x: LANE_LABEL_WIDTH + index * columnWidth + CONNECTOR_GAP / 2,
      y: laneTop + (laneHeight - height) / 2,
      width: nodeWidth,
      height,
      doesLines,
      hurtsLines,
    };
  });
  const connectors = placed.slice(1).map((to, index) => connect(placed[index] ?? to, to));
  const motion = planMotion(placed, connectors);

  return html`
    <div class="flow__scroll">
      <svg class="flow" viewBox="0 0 ${totalWidth} ${totalHeight}" width="${totalWidth}"
        role="img" aria-label="${describeFlow(story)}">
        <defs>
          <marker id="flow-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8"
            orient="auto-start-reverse">
            <path class="flow__arrowhead" d="M0 0.5 7.5 4 0 7.5z" />
          </marker>
        </defs>
        ${lanes.map((lane, index) =>
          renderLane(
            lane,
            laneTops[index] ?? 0,
            laneHeights[index] ?? 0,
            totalWidth,
            index,
            placed,
          ),
        )}
        ${connectors.map(
          (connector) =>
            html`<path class="flow__line" d="${connector.drawnPath}" marker-end="url(#flow-arrow)" />`,
        )}
        ${placed.map((node, index) => renderNode(node, motion.stuckWindows[index]))}
        ${
          motion.path !== '' &&
          html`
            <circle class="flow__token" r="5.5">
              <animateMotion dur="${motion.seconds}s" repeatCount="indefinite" calcMode="linear"
                path="${motion.path}" keyPoints="${motion.keyPoints}" keyTimes="${motion.keyTimes}" />
            </circle>`
        }
      </svg>
    </div>`;
}

/** The flow in a sentence, for a reader who cannot see the drawing. */
function describeFlow(story: Story): string {
  return story.steps
    .map((step) => `${step.who}: ${step.does}${step.hurts === undefined ? '' : ` (${step.hurts})`}`)
    .join('. Then ');
}

function renderLane(
  lane: Lane,
  top: number,
  height: number,
  width: number,
  index: number,
  placed: readonly PlacedStep[],
): SafeHtml {
  const isEmpty = !placed.some((node) => node.step.who === lane.who);
  const labelLines = wrapText(lane.who, charactersThatFit(LANE_LABEL_WIDTH - 44, WHO_STYLE));
  const firstBaseline =
    top + height / 2 - ((labelLines.length - 1) * WHO_LINE_HEIGHT) / 2 + WHO_STYLE.fontSizePx / 3;

  return html`
    <g class="flow__lane ${isEmpty ? 'flow__lane--empty' : ''}">
      <rect class="flow__band ${index % 2 === 0 ? 'flow__band--tinted' : ''}" x="0" y="${top}"
        width="${width}" height="${height}" rx="10" />
      <svg class="flow__icon" x="12" y="${top + height / 2 - 9}" width="18" height="18"
        viewBox="0 0 16 16" aria-hidden="true">${KIND_ICON[lane.kind]}</svg>
      ${svgTextLines(labelLines, 38, firstBaseline, WHO_LINE_HEIGHT, 'flow__who')}
    </g>`;
}

function renderNode(node: PlacedStep, stuckWindow: StuckWindow | undefined): SafeHtml {
  const { step, x, y, width, height } = node;
  const classes = [
    'flow__node',
    `flow__node--${step.kind}`,
    node.isNew ? 'flow__node--new' : '',
    step.hurts === undefined ? '' : 'flow__node--hurts',
  ];
  const textX = x + NODE_PADDING_X;
  const doesTop = y + NODE_PADDING_Y + (node.isNew ? NEW_TAG_HEIGHT : 0);
  const doesBaseline = doesTop + DOES_STYLE.fontSizePx;
  const hurtsTop = doesTop + node.doesLines.length * DOES_LINE_HEIGHT + HURTS_GAP / 2;

  return html`
    <g class="${classes.filter((name) => name !== '').join(' ')}">
      <rect class="flow__box" x="${x}" y="${y}" width="${width}" height="${height}" rx="11" />
      ${
        stuckWindow !== undefined &&
        html`
          <rect class="flow__stuck" x="${x - 4}" y="${y - 4}" width="${width + 8}" height="${height + 8}"
            rx="14" opacity="0">
            <animate attributeName="opacity" dur="${stuckWindow.seconds}s" repeatCount="indefinite"
              values="0;0;1;0.35;1;0;0" keyTimes="${stuckWindow.keyTimes}" />
          </rect>`
      }
      ${node.isNew && html`<text class="flow__new" x="${textX}" y="${y + NODE_PADDING_Y + 9}">NEW</text>`}
      ${svgTextLines(node.doesLines, textX, doesBaseline, DOES_LINE_HEIGHT, 'flow__does')}
      ${
        node.hurtsLines.length > 0 &&
        html`
          <line class="flow__rule" x1="${textX}" x2="${x + width - NODE_PADDING_X}" y1="${hurtsTop}"
            y2="${hurtsTop}" />
          <text class="flow__mark" x="${textX}" y="${hurtsTop + HURTS_GAP / 2 + HURTS_STYLE.fontSizePx - 1}">!</text>
          ${svgTextLines(
            node.hurtsLines,
            textX + 12,
            hurtsTop + HURTS_GAP / 2 + HURTS_STYLE.fontSizePx - 1,
            HURTS_LINE_HEIGHT,
            'flow__hurts',
          )}`
      }
    </g>`;
}

type Connector = {
  /** The line as drawn, with rounded corners and room left for the arrowhead. */
  drawnPath: string;
  /** The same route with square corners, whose length is exact, for the dot to travel. */
  motionPath: string;
  length: number;
};

/** Routes a line from the right edge of one step to the left edge of the next. */
function connect(from: PlacedStep, to: PlacedStep): Connector {
  const startX = from.x + from.width;
  const startY = from.y + from.height / 2;
  const endX = to.x - 2;
  const endY = to.y + to.height / 2;
  const middleX = (startX + endX) / 2;
  const drop = endY - startY;

  if (Math.abs(drop) < 1) {
    return {
      drawnPath: `M${startX} ${startY}H${endX}`,
      motionPath: `M${startX} ${startY}L${endX} ${endY}`,
      length: endX - startX,
    };
  }
  const radius = Math.min(9, Math.abs(drop) / 2, (endX - startX) / 2);
  const down = Math.sign(drop);
  return {
    drawnPath:
      `M${startX} ${startY}H${middleX - radius}Q${middleX} ${startY} ${middleX} ${startY + down * radius}` +
      `V${endY - down * radius}Q${middleX} ${endY} ${middleX + radius} ${endY}H${endX}`,
    motionPath: `M${startX} ${startY}L${middleX} ${startY}L${middleX} ${endY}L${endX} ${endY}`,
    length: endX - startX + Math.abs(drop),
  };
}

type StuckWindow = { seconds: number; keyTimes: string };

type Motion = {
  path: string;
  seconds: number;
  keyPoints: string;
  keyTimes: string;
  /** For each step that hurts, when in the loop the dot is stuck there. */
  stuckWindows: (StuckWindow | undefined)[];
};

/**
 * Times the travelling dot: along each line in turn, a short stay at an ordinary step, a long
 * stay at a step that hurts, and a rest at the end before the loop starts again.
 */
function planMotion(placed: readonly PlacedStep[], connectors: readonly Connector[]): Motion {
  const totalLength = connectors.reduce((sum, connector) => sum + connector.length, 0);
  if (connectors.length === 0 || totalLength === 0) {
    return { path: '', seconds: 0, keyPoints: '', keyTimes: '', stuckWindows: [] };
  }
  /** Keeps a stay just short of the end of a line, where the next line's start is ambiguous. */
  const nudge = 0.5 / totalLength;
  const moments: { seconds: number; point: number }[] = [{ seconds: 0, point: 0 }];
  const stuckSpans: ([number, number] | undefined)[] = placed.map(() => undefined);
  let seconds = STAY_SECONDS;
  let travelled = 0;
  moments.push({ seconds, point: 0 });

  connectors.forEach((connector, index) => {
    const isLast = index === connectors.length - 1;
    const arrivesAt = placed[index + 1];
    travelled += connector.length;
    const point = Math.min(1, travelled / totalLength) - (isLast ? 0 : nudge);
    seconds += TRAVEL_SECONDS;
    moments.push({ seconds, point });
    const stay = isLast
      ? REST_SECONDS
      : arrivesAt?.step.hurts === undefined
        ? STAY_SECONDS
        : STUCK_SECONDS;
    if (arrivesAt?.step.hurts !== undefined) {
      stuckSpans[index + 1] = [seconds, seconds + (isLast ? REST_SECONDS : STUCK_SECONDS)];
    }
    seconds += stay;
    moments.push({ seconds, point });
    if (!isLast) moments.push({ seconds: seconds + 0.01, point: point + 2 * nudge });
    if (!isLast) seconds += 0.01;
  });

  const share = (at: number): string => (at / seconds).toFixed(4);
  return {
    path: connectors.map((connector) => connector.motionPath).join(''),
    seconds: Number(seconds.toFixed(2)),
    keyPoints: moments.map(({ point }) => Math.max(0, point).toFixed(4)).join(';'),
    keyTimes: moments.map((moment) => share(moment.seconds)).join(';'),
    stuckWindows: stuckSpans.map((span) => {
      if (span === undefined) return undefined;
      const [from, to] = span;
      const fade = Math.min(0.25, (to - from) / 4);
      return {
        seconds: Number(seconds.toFixed(2)),
        keyTimes: [0, from, from + fade, (from + to) / 2, to - fade, to, seconds]
          .map((at, index, all) => (index === all.length - 1 ? '1' : share(at)))
          .join(';'),
      };
    }),
  };
}
