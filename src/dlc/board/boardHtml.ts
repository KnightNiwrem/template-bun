import { renderAsksSection } from './asksSection.ts';
import { renderBackgroundSection } from './backgroundSection.ts';
import type { Board } from './boardModel.ts';
import { BOARD_STYLES } from './boardStyles.ts';
import { renderPlanSection } from './planSection.ts';
import { renderProblemSection } from './problemSection.ts';
import { html, SafeHtml } from './safeHtml.ts';

/**
 * Renders the board as a briefing in layers. The open page is the brief a newcomer can take in
 * at one sitting: the problem and the proposal as a before and after, what is needed from the
 * reader with one line per ask, and where the plan stands. Everything behind those, such as the
 * reasoning for a decision or the list of pull requests, is folded under the line it supports
 * and opens on request. `readingLoad.ts` holds the open page to a budget of words.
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
      content="Briefing on one problem in a software project. It states the problem and the proposal, lists what is needed from the reader with the choices that are hardest to undo first, and shows the plan as pull requests sized for review."
    />
    <style>${new SafeHtml(BOARD_STYLES)}</style>
  </head>
  <body>
    <main>
      ${renderProblemSection(board)}
      ${renderAsksSection(board)}
      ${renderPlanSection(board)}
      ${renderBackgroundSection(board)}
    </main>
  </body>
</html>
`;
  return page.markup;
}
