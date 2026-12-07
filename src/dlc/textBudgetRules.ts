import type { Finding } from './finding.ts';
import type { RecordSet } from './records.ts';

/**
 * The longest each kind of sentence may be before the board turns back into a wall of text.
 * Labels inside drawings have hard limits in the record shapes; these are the softer limits for
 * sentences, reported as warnings.
 */
export const TEXT_BUDGET_CHARACTERS = {
  title: 60,
  problemStatement: 240,
  contextStatement: 200,
  decisionQuestion: 120,
  optionSummary: 100,
  rationale: 140,
  risk: 80,
  reversalHow: 110,
  hardensWhen: 90,
  sliceOutcome: 140,
  reviewFocus: 150,
} as const;

type TextBudget = keyof typeof TEXT_BUDGET_CHARACTERS;

export function checkTextBudgets(records: RecordSet): Finding[] {
  const findings: Finding[] = [];
  const measure = (subject: string, field: string, budget: TextBudget, value?: string): void => {
    const limit = TEXT_BUDGET_CHARACTERS[budget];
    if (value !== undefined && value.length > limit) {
      findings.push({
        severity: 'warning',
        subject,
        message: `${field} is ${value.length} characters; keep it within ${limit} so the board can be scanned`,
      });
    }
  };

  for (const problem of records.problems) {
    measure(problem.id, 'title', 'title', problem.title);
    measure(problem.id, 'statement', 'problemStatement', problem.statement);
  }
  for (const context of records.contexts) {
    measure(context.id, 'statement', 'contextStatement', context.statement);
  }
  for (const decision of records.decisions) {
    measure(decision.id, 'title', 'title', decision.title);
    measure(decision.id, 'question', 'decisionQuestion', decision.question);
    measure(decision.id, 'rationale', 'rationale', decision.rationale);
    measure(decision.id, 'hardensWhen', 'hardensWhen', decision.hardensWhen);
    for (const option of decision.options) {
      const place = `option ${option.key}`;
      measure(decision.id, `${place} summary`, 'optionSummary', option.summary);
      measure(decision.id, `${place} reversal.how`, 'reversalHow', option.reversal.how);
      for (const risk of option.risks) measure(decision.id, `${place} risk`, 'risk', risk.risk);
    }
  }
  for (const slice of records.slices) {
    measure(slice.id, 'title', 'title', slice.title);
    measure(slice.id, 'outcome', 'sliceOutcome', slice.outcome);
    for (const focus of slice.reviewFocus) measure(slice.id, 'reviewFocus', 'reviewFocus', focus);
  }
  return findings;
}
