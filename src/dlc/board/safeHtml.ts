/** Markup that is already safe to place in a page. */
export class SafeHtml {
  constructor(readonly markup: string) {}
}

export type HtmlValue = string | number | SafeHtml | undefined | false | readonly HtmlValue[];

/**
 * Builds markup from a template. Interpolated strings are escaped, so record text can never be
 * read as markup; nested `html` results and lists of them are inserted as they are, and
 * `undefined` or `false` insert nothing.
 */
export function html(literals: TemplateStringsArray, ...values: HtmlValue[]): SafeHtml {
  const markup = literals.reduce(
    (built, literal, index) => built + literal + renderValue(values[index]),
    '',
  );
  return new SafeHtml(markup);
}

function renderValue(value: HtmlValue): string {
  if (value === undefined || value === false) return '';
  if (value instanceof SafeHtml) return value.markup;
  if (typeof value === 'number') return String(value);
  if (typeof value === 'string') return escapeHtml(value);
  return value.map(renderValue).join('');
}

const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (character) => HTML_ESCAPES[character] ?? character);
}
