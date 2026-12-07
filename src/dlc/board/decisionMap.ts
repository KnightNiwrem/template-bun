import { findOption } from '../decisionStanding.ts';
import { REVERSAL_COSTS, type ReversalCost } from '../records.ts';
import { type Ask, listAsks, reversalCostOfProposedAnswer } from './asks.ts';
import type { Board, DecisionCard } from './boardModel.ts';
import { html, type SafeHtml } from './safeHtml.ts';
import { reversalMeter } from './scales.ts';

const WHAT_UNDOING_TAKES: Record<ReversalCost, string> = {
  trivial: 'minutes',
  cheap: 'one small pull request',
  costly: 'days of rework',
  irreversible: 'cannot be taken back',
};

/** Who stands behind a decision, which is the row it is drawn in. */
type Standing = 'waiting' | 'by-agent' | 'by-user';

/**
 * Maps every decision in force or waiting by two things: what undoing it would cost, left to
 * right, and who decides it, top to bottom. One look shows where the weight is, what the agent
 * took on itself, and that it took nothing that is costly or impossible to undo, which is the
 * area drawn as closed to it.
 *
 * Decisions waiting for the reader are numbered as in the list of asks. Decisions already taken
 * are dots, named when pointed at and listed in the background.
 */
export function renderDecisionMap(board: Board): SafeHtml | false {
  const asks = listAsks(board);
  const placed = board.decisionCards.flatMap((card) => {
    const standing = standingOf(card);
    return standing === undefined
      ? []
      : [
          {
            card,
            standing,
            cost: standing === 'waiting' ? reversalCostOfProposedAnswer(card) : card.reversalCost,
          },
        ];
  });
  if (placed.length === 0) return false;

  const cell = (standing: Standing, cost: ReversalCost): SafeHtml => html`
    <td class="map__cell">
      ${placed
        .filter((entry) => entry.standing === standing && entry.cost === cost)
        .map(({ card }) => renderMarker(card, asks))}
    </td>`;
  const hasRow = (standing: Standing): boolean =>
    placed.some((entry) => entry.standing === standing);

  return html`
    <figure class="map">
      <figcaption>Every decision so far, by what undoing it would cost</figcaption>
      <div class="scroll">
        <table>
          <thead>
            <tr>
              <td></td>
              ${REVERSAL_COSTS.map(
                (cost) => html`
                  <th scope="col">
                    ${reversalMeter(cost)}
                    <small>${WHAT_UNDOING_TAKES[cost]}</small>
                  </th>`,
              )}
            </tr>
          </thead>
          <tbody>
            ${
              hasRow('waiting') &&
              html`
                <tr class="map__row map__row--waiting">
                  <th scope="row">Waiting for you</th>
                  ${REVERSAL_COSTS.map((cost) => cell('waiting', cost))}
                </tr>`
            }
            <tr class="map__row">
              <th scope="row">Decided by the agent <small>yours to overrule</small></th>
              ${cell('by-agent', 'trivial')} ${cell('by-agent', 'cheap')}
              <td class="map__closed" colspan="2">Never decided without you</td>
            </tr>
            ${
              hasRow('by-user') &&
              html`
                <tr class="map__row">
                  <th scope="row">Decided by you</th>
                  ${REVERSAL_COSTS.map((cost) => cell('by-user', cost))}
                </tr>`
            }
          </tbody>
        </table>
      </div>
      <p class="legend">
        ${hasRow('waiting') && html`<span><i class="map__ask map__ask--key">n</i> ask number n, in the list below</span>`}
        <span><i class="map__dot"></i> a decision already taken; point at it for its name</span>
        ${placed.some(({ card }) => card.lane === 'firm') && html`<span><i class="map__dot map__dot--firm"></i> firm: only you can lift it</span>`}
      </p>
    </figure>`;
}

function standingOf(card: DecisionCard): Standing | undefined {
  switch (card.lane) {
    case 'awaiting-answer':
    case 'awaiting-reconfirmation':
      return 'waiting';
    case 'decided-by-agent':
      return 'by-agent';
    case 'decided-with-user':
    case 'firm':
      return 'by-user';
    case 'history':
      return undefined;
  }
}

function renderMarker(card: DecisionCard, asks: readonly Ask[]): SafeHtml {
  const { decision } = card;
  const askNumber =
    asks.findIndex((ask) => ask.kind === 'decide' && ask.card.decision.id === decision.id) + 1;
  if (askNumber > 0) {
    return html`<a class="map__ask" href="#ask-${askNumber}" title="${decision.title}">${askNumber}</a>`;
  }
  const chosen = findOption(decision, decision.chosen);
  const isFirm = card.lane === 'firm';
  return html`<span class="map__dot ${isFirm ? 'map__dot--firm' : ''}" role="img"
    aria-label="${decision.title}"
    title="${decision.title}: ${chosen?.name ?? ''}${isFirm ? ' (firm)' : ''}"></span>`;
}
