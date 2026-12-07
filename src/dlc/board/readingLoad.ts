/**
 * Measures how much a briefing asks a reader to read before they open anything. A page can show
 * every fact and still fail its reader by being a slab of text, so the words on the open page
 * are counted and held to a budget, the way changed lines are for a pull request.
 */

/** How many words the open page may carry before reading it becomes work. */
export const READING_BUDGET = { yellowFlagAboveWords: 450, redFlagAboveWords: 700 } as const;

export type ReadingLoad = 'within-budget' | 'yellow-flag' | 'red-flag';

export type ReadingMeasurement = {
  /** Words a reader sees without opening any folded section. */
  openWords: number;
  /** Words inside folded sections, which a reader sees only by asking for them. */
  foldedWords: number;
  readingLoad: ReadingLoad;
};

/** A reader new to a subject takes in about this many words a minute when reading to understand. */
const WORDS_READ_PER_MINUTE = 200;

const VOID_TAGS = new Set(['br', 'hr', 'img', 'input', 'link', 'meta']);

/** `<!DOCTYPE …>` and `<!-- … -->`, which are markup but do not look like tags. */
const DECLARATIONS_AND_COMMENTS = /<!--[\s\S]*?-->|<![^>]*>/g;

/** Where text currently being scanned would be seen: on the page, in a fold, or not at all. */
type Visibility = 'open' | 'folded' | 'unread';

type OpenElement = {
  tag: string;
  /** Where text directly inside this element is seen. */
  visibility: Visibility;
  /** For a closed `<details>`: where its `<summary>` is seen, which is where the fold itself sits. */
  summaryVisibility?: Visibility;
};

export function classifyReadingLoad(openWords: number): ReadingLoad {
  if (openWords > READING_BUDGET.redFlagAboveWords) return 'red-flag';
  if (openWords > READING_BUDGET.yellowFlagAboveWords) return 'yellow-flag';
  return 'within-budget';
}

/**
 * Counts the words in a rendered briefing. Text inside a `<details>` that is not `open` counts as
 * folded, apart from its `<summary>`, which sits on the page. Text that is not read as prose is
 * left out: the head, styles, titles used as tooltips, and anything marked `aria-hidden`, such as
 * the numbers drawn on a chart.
 */
export function measureReadingLoad(pageMarkup: string): ReadingMeasurement {
  const counts: Record<Visibility, number> = { open: 0, folded: 0, unread: 0 };
  const stack: OpenElement[] = [];
  const visibilityHere = (): Visibility => stack.at(-1)?.visibility ?? 'open';
  const tagPattern = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)((?:"[^"]*"|[^>"])*)>/g;

  const markup = pageMarkup.replace(DECLARATIONS_AND_COMMENTS, '');

  let textStart = 0;
  for (const match of markup.matchAll(tagPattern)) {
    const [whole, closing, rawTag = '', attributes = ''] = match;
    counts[visibilityHere()] += countWords(markup.slice(textStart, match.index));
    textStart = match.index + whole.length;

    const tag = rawTag.toLowerCase();
    if (closing === '/') {
      const openedAt = stack.findLastIndex((element) => element.tag === tag);
      if (openedAt >= 0) stack.length = openedAt;
      continue;
    }
    if (VOID_TAGS.has(tag) || attributes.trimEnd().endsWith('/')) continue;
    stack.push(describeElement(tag, attributes, stack.at(-1), visibilityHere()));
  }
  counts[visibilityHere()] += countWords(markup.slice(textStart));

  return {
    openWords: counts.open,
    foldedWords: counts.folded,
    readingLoad: classifyReadingLoad(counts.open),
  };
}

function describeElement(
  tag: string,
  attributes: string,
  parent: OpenElement | undefined,
  inherited: Visibility,
): OpenElement {
  if (inherited === 'unread' || ['head', 'style', 'title', 'script'].includes(tag)) {
    return { tag, visibility: 'unread' };
  }
  if (/\saria-hidden="true"/.test(attributes)) return { tag, visibility: 'unread' };
  if (tag === 'summary' && parent?.summaryVisibility !== undefined) {
    return { tag, visibility: parent.summaryVisibility };
  }
  if (tag === 'details' && !/\sopen(\s|=|$)/.test(attributes)) {
    return { tag, visibility: 'folded', summaryVisibility: inherited };
  }
  return { tag, visibility: inherited };
}

const READING_LOAD_LABEL: Record<ReadingLoad, string> = {
  'within-budget': 'within budget',
  'yellow-flag': 'YELLOW FLAG: heavy to read; fold or cut what a newcomer does not need first',
  'red-flag': 'RED FLAG: a wall of text; cut it down before showing it',
};

export function formatReadingMeasurement(measurement: ReadingMeasurement): string {
  const minutes = Math.max(1, Math.round(measurement.openWords / WORDS_READ_PER_MINUTE));
  return [
    `Reading budget: ${measurement.openWords} words on the open page, about ${minutes} ${minutes === 1 ? 'minute' : 'minutes'} to read: ${READING_LOAD_LABEL[measurement.readingLoad]}`,
    `  (yellow flag above ${READING_BUDGET.yellowFlagAboveWords}, red flag above ${READING_BUDGET.redFlagAboveWords}; ${measurement.foldedWords} more words are folded away)`,
  ].join('\n');
}

/** Counts tokens that hold a letter or digit, so stray punctuation between tags is not a word. */
function countWords(text: string): number {
  return text
    .replace(/&[a-z#0-9]+;/gi, "'")
    .split(/\s+/)
    .filter((token) => /[\p{L}\p{N}]/u.test(token)).length;
}
