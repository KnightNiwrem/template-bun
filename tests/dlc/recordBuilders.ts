import {
  type Context,
  contextSchema,
  type Decision,
  type DecisionOption,
  decisionSchema,
  type Problem,
  problemSchema,
  type RecordSet,
  type ReversalCost,
  type Slice,
  sliceSchema,
} from '../../src/dlc/records.ts';

/** Builders for valid records; each test overrides only the fields it is about. */

export function buildProblem(overrides: Partial<Problem> = {}): Problem {
  return problemSchema.parse({
    id: 'P-001',
    title: 'Invoices cannot be exported',
    status: 'accepted',
    statement: 'Finance staff retype invoice totals because there is no export.',
    affected: ['Finance staff'],
    desiredOutcome: 'Invoices can be exported without retyping.',
    successSignals: ['A month of invoices exports in one action'],
    raisedBy: 'user',
    raisedOn: '2026-11-02',
    ...overrides,
  });
}

export function buildFact(overrides: Partial<Context> = {}): Context {
  return contextSchema.parse({
    id: 'C-001',
    kind: 'fact',
    status: 'active',
    statement: 'Invoices are stored in one table.',
    source: 'src/invoices/schema.ts',
    asOf: '2026-11-02',
    relatesTo: ['P-001'],
    ...overrides,
  });
}

export function buildOption(
  key: string,
  reversalCost: ReversalCost = 'cheap',
  overrides: Partial<DecisionOption> = {},
): DecisionOption {
  return {
    key,
    name: `Option ${key}`,
    summary: `Do it the ${key} way.`,
    gains: [],
    costs: [],
    risks: [],
    ratings: [],
    effort: 'small',
    reversal: { cost: reversalCost, how: 'Replace it in one pull request.' },
    ...overrides,
  };
}

export function buildOpenDecision(overrides: Partial<Decision> = {}): Decision {
  return decisionSchema.parse({
    id: 'D-001',
    title: 'Export format',
    question: 'Which format should the export produce?',
    status: 'open',
    problem: 'P-001',
    appliesTo: 'The invoice export only.',
    options: [buildOption('a', 'costly'), buildOption('b', 'costly')],
    recommended: 'a',
    rationale: 'It matches what finance staff already import.',
    ...overrides,
  });
}

export function buildTentativeDecision(overrides: Partial<Decision> = {}): Decision {
  return buildOpenDecision({
    status: 'tentative',
    chosen: 'a',
    decidedBy: 'user',
    decidedOn: '2026-11-03',
    revisitWhen: ['A second consumer of the export appears'],
    ...overrides,
  });
}

export function buildSlice(overrides: Partial<Slice> = {}): Slice {
  return sliceSchema.parse({
    id: 'S-001',
    title: 'Export one invoice',
    status: 'planned',
    problem: 'P-001',
    outcome: 'A single invoice can be exported from the command line.',
    estimatedLines: 200,
    risk: 'low',
    reviewFocus: ['Rounding of totals in src/invoices/export.ts'],
    proof: ['bun test tests/invoices/export.test.ts'],
    ...overrides,
  });
}

export function buildRecordSet(overrides: Partial<RecordSet> = {}): RecordSet {
  return { problems: [buildProblem()], contexts: [], decisions: [], slices: [], ...overrides };
}
