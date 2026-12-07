import { html, type SafeHtml } from './safeHtml.ts';

/**
 * SVG has no text wrapping, so drawings break their labels into lines themselves. Widths are
 * estimated from the character count, which is close enough for short labels in one typeface.
 */

/** Average glyph width as a share of the font size, for the system sans at regular weight. */
const GLYPH_WIDTH_PER_EM = 0.5;
/** Bold text runs a little wider. */
const BOLD_GLYPH_WIDTH_PER_EM = 0.545;

export type TextStyle = { fontSizePx: number; isBold?: boolean };

/** How many characters of the given style fit in `widthPx`. */
export function charactersThatFit(widthPx: number, style: TextStyle): number {
  const perEm = style.isBold === true ? BOLD_GLYPH_WIDTH_PER_EM : GLYPH_WIDTH_PER_EM;
  return Math.max(4, Math.floor(widthPx / (style.fontSizePx * perEm)));
}

/**
 * Breaks `text` into lines of at most `maxCharacters`, at spaces. A single word longer than a
 * line stays whole on its own line.
 */
export function wrapText(text: string, maxCharacters: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/).filter((part) => part !== '')) {
    const extended = line === '' ? word : `${line} ${word}`;
    if (extended.length <= maxCharacters || line === '') {
      line = extended;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

/**
 * Lines of text as one SVG `<text>`, the first line's baseline at `y`.
 *
 * @param anchor where `x` sits in each line: its start, middle, or end
 */
export function svgTextLines(
  lines: readonly string[],
  x: number,
  y: number,
  lineHeightPx: number,
  className: string,
  anchor: 'start' | 'middle' | 'end' = 'start',
): SafeHtml {
  return html`
    <text class="${className}" x="${x}" y="${y}" text-anchor="${anchor}">
      ${lines.map((line, index) => html`<tspan x="${x}" dy="${index === 0 ? 0 : lineHeightPx}">${line}</tspan>`)}
    </text>`;
}
