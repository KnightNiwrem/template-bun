import { renderAsksSection } from './asksSection.ts';
import type { Board } from './boardModel.ts';
import { BOARD_STYLES } from './boardStyles.ts';
import { renderDecisionLogSection } from './decisionLogSection.ts';
import { renderPlanSection } from './planSection.ts';
import { renderProblemSection } from './problemSection.ts';
import { renderReferenceSection } from './referenceSection.ts';
import { html, SafeHtml } from './safeHtml.ts';
import { renderSummary } from './summarySection.ts';

/**
 * Renders the board as a briefing, in the order a person presenting it would speak: the answer
 * first (the problem, the proposal, what is needed, where things stand), then the understanding
 * behind it, the asks, what has been decided, the plan, and reference material folded away.
 *
 * The result is one self-contained HTML document with no scripts and no network requests, so it
 * opens from disk, attaches to a message, or publishes as a page unchanged.
 */
export function renderBoardHtml(board: Board): string {
  const { problem } = board;
  const page = html`<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${problem.title}</title>
    <meta
      name="claude:search"
      content="Briefing on one problem in a software project. It states the problem and the proposal, lists what is needed from the reader with the costliest choices first, and shows the plan as pull requests sized for review."
    />
    <style>${new SafeHtml(BOARD_STYLES)}</style>
  </head>
  <body>
    <main>
      ${renderSummary(board)}
      ${renderProblemSection(board)}
      ${renderAsksSection(board)}
      ${renderDecisionLogSection(board)}
      ${renderPlanSection(board)}
      ${renderReferenceSection(board)}
    </main>
  </body>
</html>
`;
  return page.markup;
}
