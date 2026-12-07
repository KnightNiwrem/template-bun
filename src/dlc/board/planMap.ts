import type { Problem } from '../records.ts';
import { REVIEW_BUDGET } from '../reviewBudget.ts';
import { listAsks } from './asks.ts';
import type { Board, PlanStep } from './boardModel.ts';
import { html, type SafeHtml } from './safeHtml.ts';
import { isWaitingForAnAnswer } from './standing.ts';
import { charactersThatFit, svgTextLines, wrapText } from './svgText.ts';

const STATES_IN_LEGEND = [
  { state: 'merged', words: 'merged' },
  { state: 'in-review', words: 'open for your review' },
  { state: 'built', words: 'written, not yet opened' },
  { state: 'in-progress', words: 'being written' },
  { state: 'planned', words: 'planned' },
  { state: 'waiting', words: 'waiting for your answer' },
] as const;

type ChartState = (typeof STATES_IN_LEGEND)[number]['state'];

/**
 * How many lines an hour a reviewer can read before finding far fewer defects, from SmartBear's
 * study of code review at Cisco. Used to turn a plan's size into the review time it asks for.
 */
const CAREFUL_REVIEW_LINES_PER_HOUR = 400;

const WIDTH = 1040;
const ROOT_WIDTH = 178;
const BRANCH_WIDTH = 52;
const LANE_LABEL_WIDTH = 204;
const RIGHT_MARGIN = 78;
const WIDEST_COLUMN = 56;
/** A plan this short has room to name each pull request under its bar. */
const MOST_PULL_REQUESTS_NAMED = 6;
const NAMED_COLUMN_WIDTH = 168;
const TITLE_STYLE = { fontSizePx: 12.5 } as const;
const TITLE_LINE_HEIGHT = 16;
const PIXELS_PER_LINE = 36 / REVIEW_BUDGET.yellowFlagAboveLines;
/** Bars are cut off a little above the red flag, so one huge pull request cannot flatten the rest. */
const MOST_LINES_DRAWN = 1200;
const LANE_PADDING_TOP = 14;
const LANE_PADDING_BOTTOM = 9;
const GATE_ROW_HEIGHT = 24;
const HARDENING_ROW_HEIGHT = 30;
const AXIS_HEIGHT = 24;
const ROOT_STYLE = { fontSizePx: 14.5, isBold: true } as const;
const LABEL_STYLE = { fontSizePx: 13.5, isBold: true } as const;

type Lane = { problem: Problem; label: string | undefined; steps: PlanStep[] };

/**
 * Draws the plan as one picture: the problem branching into its parts on the left, and each
 * part's pull requests on the right, placed in the order they merge and drawn as bars against
 * the review budget. A bar's colour is its state. A numbered circle over a bar is the ask whose
 * answer it waits for, and a vertical line with a lock, after the pull request that hardens a
 * decision, is where changing it stops being cheap. Pointing at a pull request draws lines to the ones it builds on.
 */
export function renderPlanMap(board: Board): SafeHtml {
  const lanes = lanesOf(board);
  const hasTree = lanes.length > 1;
  const left = hasTree ? ROOT_WIDTH + BRANCH_WIDTH + LANE_LABEL_WIDTH + 12 : 0;
  const count = board.plan.length;
  const namesPullRequests = !hasTree && count <= MOST_PULL_REQUESTS_NAMED;
  const columnWidth = Math.min(
    namesPullRequests ? NAMED_COLUMN_WIDTH : WIDEST_COLUMN,
    (WIDTH - left - RIGHT_MARGIN) / count,
  );
  const titleLines = board.plan.map((step) =>
    namesPullRequests
      ? wrapText(step.slice.title, charactersThatFit(columnWidth - 14, TITLE_STYLE))
      : [],
  );
  const titlesHeight = Math.max(0, ...titleLines.map((lines) => lines.length)) * TITLE_LINE_HEIGHT;
  const barWidth = Math.min(26, columnWidth - 8);
  const plotRight = left + count * columnWidth;
  const hardening = board.plan
    .map((step, index) => ({ step, index }))
    .filter(({ step }) => step.hardeningDecisions.length > 0 && step.slice.status !== 'merged');
  const top = hardening.length > 0 ? HARDENING_ROW_HEIGHT : 0;

  const barHeight = (step: PlanStep): number =>
    Math.max(3, Math.min(step.slice.estimatedLines, MOST_LINES_DRAWN) * PIXELS_PER_LINE);
  const laneHeights = lanes.map((lane) => {
    const tallest = Math.max(
      REVIEW_BUDGET.yellowFlagAboveLines * PIXELS_PER_LINE,
      ...lane.steps.map(barHeight),
    );
    const hasGate = lane.steps.some(isWaitingForAnAnswer);
    return LANE_PADDING_TOP + (hasGate ? GATE_ROW_HEIGHT : 0) + tallest + LANE_PADDING_BOTTOM;
  });
  const laneTops = laneHeights.map(
    (_, index) => top + laneHeights.slice(0, index).reduce((sum, height) => sum + height, 0),
  );
  const lanesBottom = top + laneHeights.reduce((sum, height) => sum + height, 0);
  const totalHeight = lanesBottom + AXIS_HEIGHT + titlesHeight;

  const asks = listAsks(board);
  const askNumberFor = (step: PlanStep): number =>
    asks.findIndex(
      (ask) => ask.kind === 'decide' && step.blockedByDecisionIds.includes(ask.card.decision.id),
    ) + 1;

  const bars = board.plan.map((step, index) => {
    const laneIndex = lanes.findIndex((lane) => lane.steps.includes(step));
    const baseline =
      (laneTops[laneIndex] ?? 0) + (laneHeights[laneIndex] ?? 0) - LANE_PADDING_BOTTOM;
    const height = barHeight(step);
    return {
      step,
      index,
      laneIndex,
      x: left + index * columnWidth + (columnWidth - barWidth) / 2,
      baseline,
      top: baseline - height,
    };
  });
  const barOf = (sliceId: string) => bars.find((bar) => bar.step.slice.id === sliceId);
  const middleOf = (bar: (typeof bars)[number]): number => (bar.top + bar.baseline) / 2;
  const totalLines = board.plan.reduce((total, step) => total + step.slice.estimatedLines, 0);

  return html`
    <figure class="plan-map">
      <figcaption>
        ${count} pull ${count === 1 ? 'request' : 'requests'} in merge order, against the
        ${REVIEW_BUDGET.yellowFlagAboveLines}-line review budget
        <span class="quiet">
          about ${totalLines.toLocaleString('en-US')} lines, roughly
          ${Math.ceil(totalLines / CAREFUL_REVIEW_LINES_PER_HOUR)} hours of careful review
        </span>
      </figcaption>
      <div class="scroll">
        <svg class="plan-map__drawing" viewBox="0 0 ${WIDTH} ${totalHeight}" width="${WIDTH}" role="img"
          aria-label="${count} pull requests in merge order, grouped by the part of the problem each serves">
          ${lanes.map((_, index) =>
            renderLaneGuides(
              index,
              laneTops[index] ?? 0,
              laneHeights[index] ?? 0,
              hasTree ? ROOT_WIDTH + BRANCH_WIDTH : 0,
              left,
              plotRight,
              bars.some((bar) => bar.laneIndex === index && bar.step.slice.estimatedLines > 650),
            ),
          )}
          ${hasTree && renderTree(board.problem, lanes, laneTops, laneHeights, top, lanesBottom)}
          ${hardening.map(({ step, index }) => {
            const x = left + (index + 1) * columnWidth;
            const choices = step.hardeningDecisions.length;
            const isNearRightEdge = x > WIDTH - 260;
            return html`
              <g class="plan-map__hardening">
                <line x1="${x}" x2="${x}" y1="${HARDENING_ROW_HEIGHT - 8}" y2="${lanesBottom}" />
                <svg x="${x - 8}" y="2" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                  <rect x="3" y="7" width="10" height="7" rx="1.5" />
                  <path d="M5.2 7V5a2.8 2.8 0 0 1 5.6 0v2" fill="none" stroke-width="1.6" />
                </svg>
                <text x="${isNearRightEdge ? x - 13 : x + 13}" y="15"
                  text-anchor="${isNearRightEdge ? 'end' : 'start'}">
                  ${choices === 1 ? '1 choice hardens' : `${choices} choices harden`} when
                  ${index + 1} merges
                </text>
              </g>`;
          })}
          ${bars.map((bar) => {
            const { step, x, baseline } = bar;
            const state: ChartState | 'dropped' = isWaitingForAnAnswer(step)
              ? 'waiting'
              : step.slice.status;
            const radius = Math.min(4, barWidth / 2, (baseline - bar.top) / 2);
            const askNumber = askNumberFor(step);
            return html`
              <g class="plan-map__pr plan-map__pr--${state} load--${step.reviewLoad}">
                <title>${bar.index + 1}. ${step.slice.title}: ${step.slice.estimatedLines} lines</title>
                ${step.slice.dependsOn.map((dependencyId) => {
                  const from = barOf(dependencyId);
                  return (
                    from !== undefined &&
                    html`<path class="plan-map__link" d="M${from.x + barWidth} ${middleOf(from)}C${
                      from.x + barWidth + 22
                    } ${middleOf(from)} ${x - 22} ${middleOf(bar)} ${x} ${middleOf(bar)}" />`
                  );
                })}
                <path d="M${x} ${baseline}V${bar.top + radius}Q${x} ${bar.top} ${x + radius} ${bar.top}H${
                  x + barWidth - radius
                }Q${x + barWidth} ${bar.top} ${x + barWidth} ${bar.top + radius}V${baseline}Z" />
                ${
                  columnWidth >= 30 &&
                  html`<text class="plan-map__lines" x="${x + barWidth / 2}" y="${bar.top - 5}"
                    text-anchor="middle" aria-hidden="true">${step.slice.estimatedLines}</text>`
                }
                ${
                  state === 'waiting' &&
                  html`
                    <circle class="plan-map__gate" cx="${x + barWidth / 2}" cy="${bar.top - 29}" r="10" />
                    <text class="plan-map__gate-number" x="${x + barWidth / 2}" y="${bar.top - 24.5}"
                      text-anchor="middle">${askNumber > 0 ? askNumber : '?'}</text>`
                }
                <text class="plan-map__order" x="${x + barWidth / 2}" y="${lanesBottom + 17}"
                  text-anchor="middle" aria-hidden="true">${bar.index + 1}</text>
                ${svgTextLines(
                  titleLines[bar.index] ?? [],
                  x + barWidth / 2,
                  lanesBottom + AXIS_HEIGHT + 12,
                  TITLE_LINE_HEIGHT,
                  'plan-map__title',
                  'middle',
                )}
              </g>`;
          })}
        </svg>
      </div>
      <p class="legend">
        ${STATES_IN_LEGEND.map(({ state, words }) => ({
          state,
          words,
          count: board.plan.filter(
            (step) => (isWaitingForAnAnswer(step) ? 'waiting' : step.slice.status) === state,
          ).length,
        }))
          .filter((entry) => entry.count > 0)
          .map(
            (entry) =>
              html`<span><i class="legend__state plan-map__pr--${entry.state}"></i> ${entry.count} ${entry.words}</span>`,
          )}
        ${[...new Set(board.plan.filter(isWaitingForAnAnswer).map(askNumberFor))]
          .filter((askNumber) => askNumber > 0)
          .map(
            (askNumber) =>
              html`<span><i class="plan-map__gate-key">${askNumber}</i> waits for ask ${askNumber} above</span>`,
          )}
      </p>
    </figure>`;
}

/** One lane per part of the problem that has work, then one for work on the problem as a whole. */
function lanesOf(board: Board): Lane[] {
  const stepsFor = (problem: Problem): PlanStep[] =>
    board.plan.filter((step) => step.slice.problem === problem.id);
  const partLanes = board.subProblems
    .map((problem) => ({ problem, label: problem.title, steps: stepsFor(problem) }))
    .filter((lane) => lane.steps.length > 0);
  const wholeSteps = stepsFor(board.problem);
  if (partLanes.length === 0)
    return [{ problem: board.problem, label: undefined, steps: board.plan }];
  return wholeSteps.length === 0
    ? partLanes
    : [
        ...partLanes,
        { problem: board.problem, label: 'Work across all the parts', steps: wholeSteps },
      ];
}

/** The problem on the left, branching to the part each lane serves. */
function renderTree(
  problem: Problem,
  lanes: readonly Lane[],
  laneTops: readonly number[],
  laneHeights: readonly number[],
  top: number,
  bottom: number,
): SafeHtml {
  const rootLines = wrapText(problem.title, charactersThatFit(ROOT_WIDTH - 28, ROOT_STYLE));
  const rootHeight = rootLines.length * 19 + 26;
  const rootMiddle = (top + bottom) / 2;
  const labelX = ROOT_WIDTH + BRANCH_WIDTH + 12;

  return html`
    <g class="plan-map__tree">
      ${lanes.map((lane, index) => {
        const middle = (laneTops[index] ?? 0) + (laneHeights[index] ?? 0) / 2;
        const lines = wrapText(
          lane.label ?? '',
          charactersThatFit(LANE_LABEL_WIDTH - 16, LABEL_STYLE),
        );
        return html`
          <path class="plan-map__branch" d="M${ROOT_WIDTH} ${rootMiddle}C${ROOT_WIDTH + BRANCH_WIDTH * 0.6} ${rootMiddle} ${
            ROOT_WIDTH + BRANCH_WIDTH * 0.4
          } ${middle} ${ROOT_WIDTH + BRANCH_WIDTH} ${middle}" />
          ${svgTextLines(lines, labelX, middle - ((lines.length - 1) * 17) / 2 + 4.5, 17, 'plan-map__part')}`;
      })}
      <rect class="plan-map__root" x="0" y="${rootMiddle - rootHeight / 2}" width="${ROOT_WIDTH}"
        height="${rootHeight}" rx="11" />
      ${svgTextLines(rootLines, 14, rootMiddle - ((rootLines.length - 1) * 19) / 2 + 5, 19, 'plan-map__root-text')}
    </g>`;
}

/** A lane's band, and the review budget drawn across it as the height a bar should stay under. */
function renderLaneGuides(
  index: number,
  top: number,
  height: number,
  bandLeft: number,
  plotLeft: number,
  plotRight: number,
  showsRedFlag: boolean,
): SafeHtml {
  const baseline = top + height - LANE_PADDING_BOTTOM;
  const flag = (lines: number, words: string): SafeHtml => {
    const y = baseline - lines * PIXELS_PER_LINE;
    return html`
      <line class="plan-map__flag" x1="${plotLeft}" x2="${plotRight + 6}" y1="${y}" y2="${y}" />
      ${index === 0 && html`<text class="plan-map__flag-label" x="${plotRight + 10}" y="${y + 4}">${words}</text>`}`;
  };

  return html`
    <rect class="plan-map__band ${index % 2 === 0 ? 'plan-map__band--tinted' : ''}" x="${bandLeft}"
      y="${top}" width="${WIDTH - bandLeft}" height="${height}" rx="8" />
    <line class="plan-map__baseline" x1="${plotLeft}" x2="${plotRight}" y1="${baseline}" y2="${baseline}" />
    ${flag(REVIEW_BUDGET.yellowFlagAboveLines, `${REVIEW_BUDGET.yellowFlagAboveLines} lines`)}
    ${showsRedFlag && flag(REVIEW_BUDGET.redFlagAboveLines, `${REVIEW_BUDGET.redFlagAboveLines.toLocaleString('en-US')} lines`)}`;
}
