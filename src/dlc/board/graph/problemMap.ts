import type { Problem } from '../../records.ts';
import type { Board } from '../boardModel.ts';
import { html, type SafeHtml } from '../safeHtml.ts';
import {
  type GraphNode,
  layoutGraph,
  type PlacedNode,
  smoothPath,
  wrapLabel,
} from './graphLayout.ts';

/**
 * Draws a problem and the problems that are parts of it as a tree, each box showing its status
 * and how many of its decisions wait on the user.
 */

const BOX_WIDTH = 236;
const TITLE_LINE_LENGTH = 34;
const TITLE_LINE_HEIGHT = 14;

export function renderProblemMap(board: Board): SafeHtml | false {
  if (board.subProblems.length === 0) return false;
  const problems = [board.problem, ...board.subProblems];
  const familyIds = new Set(problems.map((problem) => problem.id));

  const nodes: GraphNode[] = problems.map((problem) => {
    const lines = wrapLabel(problem.title, TITLE_LINE_LENGTH).slice(0, 3);
    return {
      id: problem.id,
      lines,
      width: BOX_WIDTH,
      height: 38 + lines.length * TITLE_LINE_HEIGHT,
    };
  });
  const links = problems.flatMap((problem) =>
    problem.partOf !== undefined && familyIds.has(problem.partOf)
      ? [{ from: problem.partOf, to: problem.id }]
      : [],
  );
  // The layout stacks siblings in the reverse of the order their links are given.
  const layout = layoutGraph(nodes, links.reverse(), 'right');

  return html`
    <svg class="diagram problem-map" viewBox="0 0 ${layout.width} ${layout.height}"
      width="${layout.width}" height="${layout.height}" role="img"
      aria-label="${board.problem.title} and the problems that are parts of it">
      ${layout.links.map((link) => html`<path class="plan-link" d="${smoothPath(link.points)}" />`)}
      ${problems.map((problem) =>
        renderProblemBox(problem, layout.nodesById.get(problem.id), countWaiting(board, problem)),
      )}
    </svg>`;
}

function countWaiting(board: Board, problem: Problem): number {
  return board.decisionCards.filter(
    (card) =>
      card.decision.problem === problem.id &&
      (card.lane === 'awaiting-answer' || card.lane === 'awaiting-reconfirmation'),
  ).length;
}

function renderProblemBox(
  problem: Problem,
  node: PlacedNode | undefined,
  waitingDecisionCount: number,
): SafeHtml | false {
  if (node === undefined) return false;
  const left = node.x - node.width / 2;
  const top = node.y - node.height / 2;

  return html`
    <g class="problem-box problem-box--${problem.status}">
      <title>${problem.statement}</title>
      <rect class="shape" x="${left}" y="${top}" width="${node.width}" height="${node.height}" rx="8" />
      <text class="problem-box__id" x="${left + 12}" y="${top + 18}">${problem.id}</text>
      <text class="problem-box__status" x="${left + 54}" y="${top + 18}">${problem.status}</text>
      ${
        waitingDecisionCount > 0 &&
        html`
          <g class="problem-box__waiting">
            <rect x="${left + node.width - 84}" y="${top + 6}" width="74" height="17" rx="8.5" />
            <text x="${left + node.width - 47}" y="${top + 18}">${waitingDecisionCount} need you</text>
          </g>`
      }
      <text class="problem-box__title" x="${left + 12}" y="${top + 36}">
        ${node.lines.map(
          (line, index) =>
            html`<tspan x="${left + 12}" dy="${index === 0 ? 0 : TITLE_LINE_HEIGHT}">${line}</tspan>`,
        )}
      </text>
    </g>`;
}
