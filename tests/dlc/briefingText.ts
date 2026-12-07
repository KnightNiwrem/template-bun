import type { SafeHtml } from '../../src/dlc/board/safeHtml.ts';

export function markupOf(part: SafeHtml | false | string): string {
  if (part === false) return '';
  return typeof part === 'string' ? part : part.markup;
}

const ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
};

/** The text a reader sees, with layout whitespace collapsed, so assertions can quote it. */
export function visibleText(part: SafeHtml | false | string): string {
  return markupOf(part)
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(amp|lt|gt|quot|#39);/g, (entity) => ENTITIES[entity] ?? entity)
    .replace(/\s+/g, ' ')
    .trim();
}
