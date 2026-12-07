import type { Decision, DecisionOption } from '../../records.ts';
import { html, type SafeHtml } from '../safeHtml.ts';
import { optionKey } from '../scales.ts';

const LEVELS = ['low', 'medium', 'high'] as const;
type Level = (typeof LEVELS)[number];

const CELL_WIDTH = 96;
const CELL_HEIGHT = 58;
const AXIS_LEFT = 88;
const AXIS_BOTTOM = 44;
const MARKER_RADIUS = 12;
/** With fewer risks than this a grid is nine cells for a dot or two, and the list says it all. */
const FEWEST_RISKS_PLOTTED = 3;

type PlottedRisk = {
  number: number;
  option: DecisionOption;
  risk: DecisionOption['risks'][number];
};

/**
 * Lists every option's risks, worst first, with what would be done about each, and when there
 * are enough of them to compare, plots them on a grid of how likely each is against how bad it
 * would be, so the ones in the top right corner stand out. A risk is numbered the same in both
 * and carries the letter of the option it comes with; the option picked in the explorer is the
 * one lit up.
 */
export function renderRiskGrid(decision: Decision): SafeHtml | false {
  const severity = (risk: PlottedRisk['risk']): number =>
    LEVELS.indexOf(risk.impact) + LEVELS.indexOf(risk.likelihood);
  const plotted: PlottedRisk[] = decision.options
    .flatMap((option) => option.risks.map((risk) => ({ option, risk })))
    .sort((left, right) => severity(right.risk) - severity(left.risk))
    .map((entry, index) => ({ ...entry, number: index + 1 }));
  if (plotted.length === 0) return false;

  const drawsGrid = plotted.length >= FEWEST_RISKS_PLOTTED;

  return html`
    <figure class="risks">
      <figcaption>What could go wrong</figcaption>
      <div class="risks__body ${drawsGrid ? '' : 'risks__body--list'}">
        ${drawsGrid && renderGrid(plotted)}
        <ol class="risks__list">
          ${plotted.map(
            (entry) => html`
              <li class="risks__item" data-option="${entry.option.key}">
                <span class="risks__number">${entry.number}</span>
                <div>
                  <strong>${entry.risk.risk}</strong>
                  <span>
                    If you choose ${optionKey(entry.option.key)} ${entry.option.name}.
                    ${!drawsGrid && `Likelihood ${entry.risk.likelihood}, impact ${entry.risk.impact}.`}
                    ${
                      entry.risk.mitigation === undefined
                        ? 'Nothing is planned against it.'
                        : `Against it: ${entry.risk.mitigation}.`
                    }
                  </span>
                </div>
              </li>`,
          )}
        </ol>
      </div>
    </figure>`;
}

function renderGrid(plotted: readonly PlottedRisk[]): SafeHtml {
  const width = AXIS_LEFT + LEVELS.length * CELL_WIDTH;
  const height = LEVELS.length * CELL_HEIGHT + AXIS_BOTTOM;
  const cellX = (likelihood: Level): number => AXIS_LEFT + LEVELS.indexOf(likelihood) * CELL_WIDTH;
  const cellY = (impact: Level): number =>
    (LEVELS.length - 1 - LEVELS.indexOf(impact)) * CELL_HEIGHT;

  return html`
        <svg class="risks__grid" viewBox="0 0 ${width} ${height}" width="${width}" role="img"
          aria-label="Risks by how likely and how bad">
          ${LEVELS.map((impact) =>
            LEVELS.map(
              (likelihood) => html`
                <rect class="risks__cell risks__cell--${LEVELS.indexOf(impact) + LEVELS.indexOf(likelihood)}"
                  x="${cellX(likelihood) + 1.5}" y="${cellY(impact) + 1.5}" width="${CELL_WIDTH - 3}"
                  height="${CELL_HEIGHT - 3}" rx="7" />`,
            ),
          )}
          ${LEVELS.map(
            (level) => html`
              <text class="risks__tick" x="${AXIS_LEFT - 10}" y="${cellY(level) + CELL_HEIGHT / 2 + 4}"
                text-anchor="end">${level}</text>
              <text class="risks__tick" x="${cellX(level) + CELL_WIDTH / 2}"
                y="${LEVELS.length * CELL_HEIGHT + 17}" text-anchor="middle">${level}</text>`,
          )}
          <text class="risks__axis" x="${AXIS_LEFT + (LEVELS.length * CELL_WIDTH) / 2}" y="${height - 6}"
            text-anchor="middle">how likely →</text>
          <text class="risks__axis" x="12" y="${(LEVELS.length * CELL_HEIGHT) / 2}" text-anchor="middle"
            transform="rotate(-90 12 ${(LEVELS.length * CELL_HEIGHT) / 2})">how bad →</text>
          ${plotted.map((entry) => {
            const sharing = plotted.filter(
              (other) =>
                other.risk.impact === entry.risk.impact &&
                other.risk.likelihood === entry.risk.likelihood,
            );
            const offset = sharing.indexOf(entry) - (sharing.length - 1) / 2;
            const x =
              cellX(entry.risk.likelihood) + CELL_WIDTH / 2 + offset * (2 * MARKER_RADIUS + 3);
            const y = cellY(entry.risk.impact) + CELL_HEIGHT / 2;
            return html`
              <g class="risks__marker" data-option="${entry.option.key}">
                <title>${entry.risk.risk}</title>
                <circle cx="${x}" cy="${y}" r="${MARKER_RADIUS}" />
                <text x="${x}" y="${y + 4.5}" text-anchor="middle">${entry.number}</text>
              </g>`;
          })}
        </svg>`;
}
