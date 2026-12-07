import type { Board } from './boardModel.ts';
import { BOARD_STYLES } from './boardStyles.ts';
import { renderDecisionLogSection } from './decisionLogSection.ts';
import { layoutDiagramFamily, renderDiagram } from './graph/flowDiagram.ts';
import { renderProblemMap } from './graph/problemMap.ts';
import { cardsNeedingTheUser, draftProblemsOf, renderNeedsYouSection } from './needsYouSection.ts';
import { renderPlanSection } from './planSection.ts';
import { html, SafeHtml } from './safeHtml.ts';
import { recordId } from './scales.ts';
import { renderUnderstandingSection } from './understandingSection.ts';

/**
 * Renders the board as one self-contained HTML document: no scripts and no network requests, so
 * it opens from disk, attaches to a message, or publishes as a page unchanged.
 */
export function renderBoardHtml(board: Board): string {
  const { problem } = board;
  const page = html`<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${problem.id} ${problem.title}</title>
    <meta
      name="claude:search"
      content="Decision board for one problem in a software project. It shows the decisions waiting on a person, ordered by how hard each is to undo, with options compared side by side."
    />
    <style>${new SafeHtml(BOARD_STYLES)}</style>
  </head>
  <body>
    <main>
      <header class="masthead">
        <p class="eyebrow">Decision board, as of ${board.asOf}</p>
        <h1>${problem.title}</h1>
        <p class="masthead__statement">${problem.statement}</p>
        <ul class="summary">
          <li>${recordId(problem.id)} <span class="status status--${problem.status}">${problem.status}</span></li>
          ${summaryItems(board).map((item) => html`<li>${item}</li>`)}
        </ul>
      </header>
      ${renderSituation(board)}
      ${renderNeedsYouSection(board)}
      ${renderPlanSection(board)}
      ${renderUnderstandingSection(board)}
      ${renderDecisionLogSection(board)}
    </main>
  </body>
</html>
`;
  return page.markup;
}

/**
 * The situation at a glance, before anything is asked: how things work today and where it hurts,
 * and the problem with its parts when it has any.
 */
function renderSituation(board: Board): SafeHtml | false {
  const { picture } = board.problem;
  const problemMap = renderProblemMap(board);
  if (picture === undefined && problemMap === false) return false;

  return html`
    <section class="situation">
      ${
        picture !== undefined &&
        html`
          <figure class="panel">
            <figcaption>How it works today, and where it hurts</figcaption>
            <div class="scroll">
              ${renderDiagram(picture, layoutDiagramFamily([picture]), board.problem.statement)}
            </div>
          </figure>`
      }
      ${
        problemMap !== false &&
        html`
          <figure class="panel">
            <figcaption>The problem and its parts</figcaption>
            <div class="scroll">${problemMap}</div>
          </figure>`
      }
    </section>`;
}

function summaryItems(board: Board): string[] {
  const cards = cardsNeedingTheUser(board);
  const answerCount = cards.filter((card) => card.lane === 'awaiting-answer').length;
  const reconfirmationCount = cards.length - answerCount;
  const yellowOrRedCount = board.plan.filter((step) => step.reviewLoad !== 'within-budget').length;

  return [
    countOf(
      draftProblemsOf(board).length,
      'problem statement to confirm',
      'problem statements to confirm',
    ),
    countOf(answerCount, 'decision needs your answer', 'decisions need your answer'),
    countOf(reconfirmationCount, 'decision to re-confirm', 'decisions to re-confirm'),
    countOf(board.openQuestions.length, 'question for you', 'questions for you'),
    countOf(board.plan.length, 'slice in the plan', 'slices in the plan'),
    countOf(yellowOrRedCount, 'slice over the review budget', 'slices over the review budget'),
  ].filter((item) => item !== undefined);
}

function countOf(count: number, singular: string, plural: string): string | undefined {
  if (count === 0) return undefined;
  return `${count} ${count === 1 ? singular : plural}`;
}
