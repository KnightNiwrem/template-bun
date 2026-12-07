import { type Ask, listAsks } from './asks.ts';
import type { Board } from './boardModel.ts';
import { html, type SafeHtml } from './safeHtml.ts';
import { describeStanding } from './standing.ts';

/**
 * The top of the briefing, which must stand on its own: the problem as its title, what is
 * proposed, what is needed from the reader, the weakest thing the proposal rests on, and where
 * the work stands.
 */
export function renderSummary(board: Board): SafeHtml {
  const { problem } = board;
  const asks = listAsks(board);
  const weakestAssumptions = board.understanding.filter(
    (context) =>
      context.kind === 'assumption' && context.status === 'active' && context.confidence === 'low',
  );

  return html`
    <header class="masthead">
      <p class="eyebrow">Briefing, as of ${board.asOf}</p>
      <h1>${problem.title}</h1>
      <div class="brief">
        <section class="brief__box">
          <h2>The proposal</h2>
          <p>${problem.proposal?.says ?? problem.desiredOutcome}</p>
        </section>
        <section class="brief__box brief__box--asks">
          <h2>Needed from you</h2>
          ${
            asks.length === 0
              ? html`<p>Nothing right now.</p>`
              : html`
                  <ol>
                    ${asks.map(
                      (ask, index) =>
                        html`<li><a href="#ask-${index + 1}">${summariseAsk(ask)}</a></li>`,
                    )}
                  </ol>`
          }
        </section>
      </div>
      ${weakestAssumptions.map(
        (assumption) => html`
          <p class="caveat">
            <strong>Not yet proven:</strong> ${assumption.statement}
            <a href="#unproven">How it will be checked</a>
          </p>`,
      )}
      <ol class="stages" aria-label="Where the work stands">
        ${describeStanding(board).map(
          (stage) => html`
            <li class="stage stage--${stage.state}">
              <strong>${stage.name}</strong>
              <span>${stage.note}</span>
            </li>`,
        )}
      </ol>
    </header>`;
}

/** One ask as a short line, worded the same wherever the ask appears. */
export function summariseAsk(ask: Ask): string {
  switch (ask.kind) {
    case 'confirm-problems':
      return 'Confirm the problem is understood';
    case 'decide':
      return ask.card.lane === 'awaiting-reconfirmation'
        ? `Re-confirm: ${ask.card.decision.title}`
        : `Decide: ${ask.card.decision.title}`;
    case 'answer':
      return ask.question.statement;
  }
}
