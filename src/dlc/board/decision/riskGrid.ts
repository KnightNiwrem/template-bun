import type { Decision } from '../../records.ts';
import { html, type SafeHtml } from '../safeHtml.ts';

const LEVELS = ['low', 'medium', 'high'] as const;
const CELL_PIXELS = 54;
const AXIS_PIXELS = 20;
const GRID_PIXELS = CELL_PIXELS * LEVELS.length;
const MARKER_RADIUS = 11;

type PlottedRisk = { marker: string; optionKey: string; risk: string; column: number; row: number };

/**
 * Plots every option's risks on a likelihood-by-impact grid, so that the option whose risks sit
 * towards the top right stands out. Each marker is the option key and the risk's number.
 */
export function renderRiskGrid(decision: Decision): SafeHtml | false {
  const risks: PlottedRisk[] = decision.options.flatMap((option) =>
    option.risks.map((risk, index) => ({
      marker: `${option.key}${index + 1}`,
      optionKey: option.key,
      risk: risk.risk,
      column: LEVELS.indexOf(risk.likelihood),
      row: LEVELS.length - 1 - LEVELS.indexOf(risk.impact),
    })),
  );
  if (risks.length === 0) return false;

  const size = AXIS_PIXELS + GRID_PIXELS;
  return html`
    <figure class="risks">
      <figcaption>Risks</figcaption>
      <div class="risks__body">
        <svg class="risk-grid" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img"
          aria-label="Risks by likelihood and impact">
          ${LEVELS.flatMap((_, row) =>
            LEVELS.map((_, column) => {
              const severity = column + (LEVELS.length - 1 - row);
              return html`<rect class="risk-grid__cell risk-grid__cell--${severity}"
                x="${AXIS_PIXELS + column * CELL_PIXELS}" y="${row * CELL_PIXELS}"
                width="${CELL_PIXELS}" height="${CELL_PIXELS}" />`;
            }),
          )}
          ${risks.map((risk, index) => renderMarker(risk, risks.slice(0, index)))}
          <text class="risk-grid__axis" x="${AXIS_PIXELS + GRID_PIXELS / 2}" y="${size - 4}">
            likelihood →
          </text>
          <text class="risk-grid__axis" transform="translate(12 ${GRID_PIXELS / 2}) rotate(-90)">
            impact →
          </text>
        </svg>
        <ol class="risks__legend">
          ${risks.map(
            (risk) => html`
              <li data-option="${risk.optionKey}">
                <span class="risks__marker">${risk.marker}</span> ${risk.risk}
              </li>`,
          )}
        </ol>
      </div>
    </figure>`;
}

/** Places a marker in its cell, stepping sideways past markers already in the same cell. */
function renderMarker(risk: PlottedRisk, earlier: readonly PlottedRisk[]): SafeHtml {
  const sharedCellCount = earlier.filter(
    (other) => other.column === risk.column && other.row === risk.row,
  ).length;
  const x =
    AXIS_PIXELS +
    risk.column * CELL_PIXELS +
    MARKER_RADIUS +
    3 +
    sharedCellCount * MARKER_RADIUS * 2;
  const y = risk.row * CELL_PIXELS + CELL_PIXELS / 2;

  return html`
    <g class="risk-grid__marker" data-option="${risk.optionKey}">
      <circle cx="${x}" cy="${y}" r="${MARKER_RADIUS}" />
      <text x="${x}" y="${y + 4}">${risk.marker}</text>
    </g>`;
}
