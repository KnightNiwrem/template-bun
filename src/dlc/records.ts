import { z } from 'zod';

/**
 * Shapes of the four lifecycle record types kept under `dlc/`.
 *
 * Problems say why work exists, context says what is known or believed, decisions say what was
 * chosen and how costly it is to change, and slices say how the work is cut into reviewable pull
 * requests. Cross-record rules live in `recordRules.ts`.
 */

const text = z.string().trim().min(1);
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'expected a YYYY-MM-DD date');
const level = z.enum(['low', 'medium', 'high']);

const problemId = z.string().regex(/^P-\d{3,}$/, 'expected an ID like P-001');
const contextId = z.string().regex(/^C-\d{3,}$/, 'expected an ID like C-001');
const decisionId = z.string().regex(/^D-\d{3,}$/, 'expected an ID like D-001');
const sliceId = z.string().regex(/^S-\d{3,}$/, 'expected an ID like S-001');

const slug = z.string().regex(/^[a-z][a-z0-9-]*$/, 'expected a lowercase slug like "web-app"');

/** Text that must fit inside a drawing or a table cell. */
function label(maxLength: number) {
  return z.string().trim().min(1).max(maxLength);
}

/**
 * A short story of who does what, in order, told to make one point. The point is stated in
 * `says`; the steps are there to show it. Steps that keep the same `id` in the stories of one
 * decision are the same step, which is how the board tells what an option adds and removes.
 */
export const storySchema = z.strictObject({
  /** The point of the picture, as one short sentence. */
  says: label(90),
  steps: z
    .array(
      z.strictObject({
        id: slug,
        /** Who or what acts in this step. */
        who: label(28),
        /** A person or team, one of our own systems, or something outside our control. */
        kind: z.enum(['person', 'system', 'outside']).default('system'),
        /** What they do, starting with a verb. */
        does: label(48),
        /** Why this step is a problem. A step that has this is drawn as a pain point. */
        hurts: label(64).optional(),
      }),
    )
    .min(2)
    .max(6),
});
export type Story = z.infer<typeof storySchema>;

/** A small table showing concretely what an option produces. */
export const sampleSchema = z.strictObject({
  caption: label(60).optional(),
  columns: z.array(label(24)).min(1).max(6),
  rows: z
    .array(z.array(z.string().max(32)))
    .min(1)
    .max(5),
});
export type Sample = z.infer<typeof sampleSchema>;

/** How expensive it is to change a choice after acting on it, ordered cheapest first. */
export const REVERSAL_COSTS = ['trivial', 'cheap', 'costly', 'irreversible'] as const;
export const reversalCostSchema = z.enum(REVERSAL_COSTS);
export type ReversalCost = z.infer<typeof reversalCostSchema>;

export const problemSchema = z.strictObject({
  id: problemId,
  title: text,
  status: z.enum(['draft', 'accepted', 'resolved', 'invalidated']),
  /** Who has which difficulty in which situation, in one to three sentences. */
  statement: text,
  affected: z.array(text).min(1),
  /** Observations showing the problem is real. */
  evidence: z.array(text).default([]),
  desiredOutcome: text,
  /** Observable signs that the problem is solved. */
  successSignals: z.array(text).min(1),
  nonGoals: z.array(text).default([]),
  /** The wider problem this one is a part of. */
  partOf: problemId.optional(),
  /** How big the problem is, as up to three counted facts drawn beside the picture. */
  measures: z
    .array(
      z.strictObject({
        value: z.number().nonnegative(),
        /** The whole that `value` is a part of, when it is one. */
        outOf: z.number().positive().optional(),
        /** What was counted, read after the number: "recent support tickets ask for an export". */
        label: label(80),
      }),
    )
    .max(3)
    .default([]),
  /** How things work today, with `hurts` on the steps where the problem is felt. */
  picture: storySchema.optional(),
  /** How things would go once the problem is solved, as currently proposed. */
  proposal: storySchema.optional(),
  /** How the proposal works underneath, for the people who will build and review it. */
  mechanism: storySchema.optional(),
  raisedBy: text,
  raisedOn: isoDate,
  /** Conditions under which this problem statement stops being valid. */
  revisitWhen: z.array(text).default([]),
});
export type Problem = z.infer<typeof problemSchema>;

const contextBase = {
  id: contextId,
  status: z.enum(['active', 'invalidated']),
  statement: text,
  asOf: isoDate,
  relatesTo: z.array(problemId).min(1),
};

export const contextSchema = z.discriminatedUnion('kind', [
  /** Something observed, with the place it can be observed again. */
  z.strictObject({ ...contextBase, kind: z.literal('fact'), source: text }),
  /** A requirement imposed from outside the work, with who imposes it. */
  z.strictObject({ ...contextBase, kind: z.literal('constraint'), source: text }),
  /** Something believed but not verified, with how it could be verified. */
  z.strictObject({
    ...contextBase,
    kind: z.literal('assumption'),
    source: text,
    confidence: level,
    verifyBy: text,
  }),
  /** Something unknown that investigation cannot settle, with who can answer it. */
  z.strictObject({
    ...contextBase,
    kind: z.literal('question'),
    askedOf: text,
    /** What the answer changes, so the person asked can see why it matters. */
    because: label(120).optional(),
    /** What the work proceeds on until the question is answered, so it does not stall. */
    assumedMeanwhile: label(120).optional(),
  }),
]);
export type Context = z.infer<typeof contextSchema>;

const optionKey = z.string().regex(/^[a-z]$/, 'expected a single lowercase letter');

export const decisionOptionSchema = z.strictObject({
  key: optionKey,
  name: text,
  summary: text,
  risks: z
    .array(
      z.strictObject({
        risk: text,
        likelihood: level,
        impact: level,
        /** What would be done to make the risk less likely or less harmful. */
        mitigation: label(90).optional(),
      }),
    )
    .default([]),
  /** How well the option does on each of the decision's criteria. */
  ratings: z
    .array(
      z.strictObject({
        criterion: slug,
        rating: z.enum(['strong', 'fair', 'weak']),
        note: label(60).optional(),
      }),
    )
    .default([]),
  /** How things would work under this option; compared with the decision's `today`. */
  picture: storySchema.optional(),
  /** What this option concretely produces. */
  sample: sampleSchema.optional(),
  effort: z.enum(['small', 'medium', 'large']),
  /** What changing away from this option later would take. */
  reversal: z.strictObject({ cost: reversalCostSchema, how: text }),
});
export type DecisionOption = z.infer<typeof decisionOptionSchema>;

export const decisionSchema = z.strictObject({
  id: decisionId,
  title: text,
  question: text,
  /**
   * `open` awaits the user; `tentative` is the current default and may be challenged; `firm` is a
   * commitment only the user can make or lift; `superseded` and `retired` are history.
   */
  status: z.enum(['open', 'tentative', 'firm', 'superseded', 'retired']),
  problem: problemId,
  /** What the decision covers, so it is not stretched to cases it never considered. */
  appliesTo: text,
  /** How things work today, as the starting point the options' pictures are compared with. */
  today: storySchema.optional(),
  /** What matters in this choice; every option is rated on each. */
  criteria: z.array(z.strictObject({ id: slug, label: label(40) })).default([]),
  options: z.array(decisionOptionSchema).min(2),
  recommended: optionKey.optional(),
  /** Why the recommended or chosen option is preferred. */
  rationale: text.optional(),
  confidence: level.optional(),
  /** The user must answer even though the choice is cheap to change, for the reason given. */
  mustAskBecause: text.optional(),
  chosen: optionKey.optional(),
  decidedBy: z.enum(['user', 'agent']).optional(),
  decidedOn: isoDate.optional(),
  /** Why the decision must not drift; required for `firm`. */
  firmBecause: text.optional(),
  /** Context records the choice depends on. */
  restsOn: z.array(contextId).default([]),
  /** Conditions under which the choice should be reopened. */
  revisitWhen: z.array(text).default([]),
  reviewBy: isoDate.optional(),
  /** The event after which changing the choice becomes more expensive. */
  hardensWhen: text.optional(),
  /** The slice whose merge triggers `hardensWhen`. */
  hardensAtSlice: sliceId.optional(),
  supersededBy: decisionId.optional(),
});
export type Decision = z.infer<typeof decisionSchema>;

export const sliceSchema = z.strictObject({
  id: sliceId,
  title: text,
  /**
   * `built` means the code is written but not yet opened as a pull request; `in-review` means the
   * pull request is open and waiting for a person.
   */
  status: z.enum(['planned', 'in-progress', 'built', 'in-review', 'merged', 'dropped']),
  problem: problemId,
  /** What is observably true once this slice merges. */
  outcome: text,
  dependsOn: z.array(sliceId).default([]),
  reliesOn: z.array(decisionId).default([]),
  /** Expected added plus deleted lines, excluding generated files. */
  estimatedLines: z.number().int().positive(),
  risk: level,
  /** Where a human reviewer's judgment matters most. */
  reviewFocus: z.array(text).min(1),
  /** Parts a reviewer can skim. */
  skimSafe: z.array(text).default([]),
  /** Evidence that will show the outcome holds. */
  proof: z.array(text).min(1),
  pullRequest: text.optional(),
});
export type Slice = z.infer<typeof sliceSchema>;

export type RecordSet = {
  problems: Problem[];
  contexts: Context[];
  decisions: Decision[];
  slices: Slice[];
};
