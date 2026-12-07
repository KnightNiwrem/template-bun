/**
 * How many authored lines one pull request may change before a human review stops being
 * practical. Generated files such as lockfiles are not counted.
 */
export const REVIEW_BUDGET = { yellowFlagAboveLines: 500, redFlagAboveLines: 1000 } as const;

export type ReviewLoad = 'within-budget' | 'yellow-flag' | 'red-flag';

export function classifyReviewLoad(authoredChangedLines: number): ReviewLoad {
  if (authoredChangedLines > REVIEW_BUDGET.redFlagAboveLines) return 'red-flag';
  if (authoredChangedLines > REVIEW_BUDGET.yellowFlagAboveLines) return 'yellow-flag';
  return 'within-budget';
}
