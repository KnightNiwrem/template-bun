import { type Decision, type DecisionOption, REVERSAL_COSTS } from '../../records.ts';
import { html, type SafeHtml } from '../safeHtml.ts';
import { REVERSAL_COST_LABEL } from '../scales.ts';
import { charactersThatFit, svgTextLines, wrapText } from '../svgText.ts';

const WIDTH = 1000;
const LABEL_WIDTH = 240;
const TRACK_LEFT = 310;
const TRACK_RIGHT = 580;
const NOTE_LEFT = 636;
const HEADER_HEIGHT = 30;
const ROW_HEIGHT = 50;
const MARKER_RADIUS = 12;
const LABEL_STYLE = { fontSizePx: 14, isBold: true } as const;
const NOTE_STYLE = { fontSizePx: 13.5 } as const;

const RATING_POSITION = { weak: 0, fair: 0.5, strong: 1 } as const;
const RATING_WORDS = { weak: 'Does poorly', fair: 'Partly', strong: 'Does well' } as const;
const EFFORT_POSITION = { large: 0, medium: 0.5, small: 1 } as const;

type Row = {
  label: string;
  /** Where each level of this row's scale sits from worse (0) to better (1). */
  stops: number[];
  /** For each option: where it sits from worse (0) to better (1), and what to say about it. */
  marks: { option: DecisionOption; position: number; note: string; tooltip?: string }[];
};

/**
 * Draws how the options trade off as profiles: one row per criterion, then effort and ease of
 * undoing, each a track running from worse on the left to better on the right. Every option is
 * a lettered marker on each track, so an option that is better throughout sits down the
 * right-hand side and one that gives something up sits to the left on that row. Beside the tracks
 * is what the option picked in the explorer does on each row, in words, where the record says
 * more than the marker's place already does. Options tied on a row share one capsule, so that
 * sitting side by side is not read as one being ahead.
 */
export function renderTradeoffProfile(decision: Decision): SafeHtml {
  const rows = rowsOf(decision);
  const height = HEADER_HEIGHT + rows.length * ROW_HEIGHT + 6;
  const rowMiddle = (index: number): number => HEADER_HEIGHT + index * ROW_HEIGHT + ROW_HEIGHT / 2;
  const xOf = (position: number): number => TRACK_LEFT + position * (TRACK_RIGHT - TRACK_LEFT);

  /** Options that share a place on a track sit side by side instead of on top of each other. */
  const markerX = (row: Row, option: DecisionOption | undefined): number => {
    const mark = row.marks.find((candidate) => candidate.option === option);
    if (mark === undefined) return xOf(0);
    const sharing = row.marks.filter((candidate) => candidate.position === mark.position);
    const offset = sharing.indexOf(mark) - (sharing.length - 1) / 2;
    return xOf(mark.position) + offset * (2 * MARKER_RADIUS + 3);
  };

  return html`
    <figure class="profile">
      <figcaption>How the options trade off</figcaption>
      <div class="scroll">
        <svg class="profile__drawing" viewBox="0 0 ${WIDTH} ${height}" width="${WIDTH}" role="img"
          aria-label="Each option rated on each criterion, from worse on the left to better on the right">
          <text class="profile__axis" x="${TRACK_LEFT - MARKER_RADIUS}" y="16">← worse</text>
          <text class="profile__axis" x="${TRACK_RIGHT + MARKER_RADIUS}" y="16" text-anchor="end">better →</text>
          ${decision.options.map(
            (option) => html`
              <g class="profile__note" data-option="${option.key}">
                <text class="profile__axis" x="${NOTE_LEFT}" y="16">What ${option.key} does: ${option.name}</text>
              </g>`,
          )}
          ${rows.map((row, index) => {
            const middle = rowMiddle(index);
            const labelLines = wrapText(row.label, charactersThatFit(LABEL_WIDTH, LABEL_STYLE));
            return html`
              <rect class="profile__band ${index % 2 === 0 ? 'profile__band--tinted' : ''}" x="0"
                y="${middle - ROW_HEIGHT / 2}" width="${WIDTH}" height="${ROW_HEIGHT}" rx="8" />
              ${svgTextLines(labelLines, 12, middle - ((labelLines.length - 1) * 17) / 2 + 5, 17, 'profile__label')}
              <line class="profile__track" x1="${TRACK_LEFT}" x2="${TRACK_RIGHT}" y1="${middle}" y2="${middle}" />
              ${row.stops.map(
                (stop) =>
                  html`<circle class="profile__stop" cx="${xOf(stop)}" cy="${middle}" r="2.5" />`,
              )}
              ${[...new Set(row.marks.map((mark) => mark.position))]
                .map((position) => row.marks.filter((mark) => mark.position === position))
                .filter((tied) => tied.length > 1)
                .map((tied) => {
                  const first = markerX(row, tied[0]?.option ?? row.marks[0]?.option);
                  const last = markerX(row, tied.at(-1)?.option ?? row.marks[0]?.option);
                  return html`<rect class="profile__tie" x="${first - MARKER_RADIUS - 4}"
                    y="${middle - MARKER_RADIUS - 4}" width="${last - first + 2 * MARKER_RADIUS + 8}"
                    height="${2 * MARKER_RADIUS + 8}" rx="${MARKER_RADIUS + 4}" />`;
                })}
              ${row.marks.map(({ option, note }) => {
                const noteLines = wrapText(
                  note,
                  charactersThatFit(WIDTH - NOTE_LEFT - 12, NOTE_STYLE),
                );
                return html`
                  <g class="profile__note" data-option="${option.key}">
                    ${svgTextLines(noteLines, NOTE_LEFT, middle - ((noteLines.length - 1) * 17) / 2 + 4.5, 17, 'profile__note-text')}
                  </g>`;
              })}`;
          })}
          ${decision.options.map((option) =>
            rows.map((row, index) => {
              const mark = row.marks.find((candidate) => candidate.option === option);
              if (mark === undefined) return false;
              const x = markerX(row, option);
              return html`
                <g class="profile__marker" data-option="${option.key}">
                  <title>${option.name}: ${mark.tooltip ?? mark.note}</title>
                  <circle cx="${x}" cy="${rowMiddle(index)}" r="${MARKER_RADIUS}" />
                  <text x="${x}" y="${rowMiddle(index) + 4.5}" text-anchor="middle">${option.key}</text>
                </g>`;
            }),
          )}
        </svg>
      </div>
    </figure>`;
}

function rowsOf(decision: Decision): Row[] {
  const criteriaRows: Row[] = decision.criteria.map((criterion) => ({
    label: criterion.label,
    stops: Object.values(RATING_POSITION),
    marks: decision.options.flatMap((option) => {
      const rating = option.ratings.find((entry) => entry.criterion === criterion.id);
      return rating === undefined
        ? []
        : [
            {
              option,
              position: RATING_POSITION[rating.rating],
              note: rating.note ?? '',
              tooltip: rating.note ?? RATING_WORDS[rating.rating],
            },
          ];
    }),
  }));
  const easiestToUndo = REVERSAL_COSTS.length - 1;

  return [
    ...criteriaRows,
    {
      label: 'Takes little effort',
      stops: Object.values(EFFORT_POSITION),
      marks: decision.options.map((option) => ({
        option,
        position: EFFORT_POSITION[option.effort],
        note: `${option.effort[0]?.toUpperCase()}${option.effort.slice(1)} effort`,
      })),
    },
    {
      label: 'Easy to undo later',
      stops: REVERSAL_COSTS.map((_, index) => index / easiestToUndo),
      marks: decision.options.map((option) => ({
        option,
        position: 1 - REVERSAL_COSTS.indexOf(option.reversal.cost) / easiestToUndo,
        note: `${REVERSAL_COST_LABEL[option.reversal.cost]}: ${option.reversal.how}`,
      })),
    },
  ];
}
