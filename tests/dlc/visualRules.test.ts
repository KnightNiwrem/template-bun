import { expect, test } from 'bun:test';
import { type RecordSet, type Story, sampleSchema, storySchema } from '../../src/dlc/records.ts';
import { checkVisuals } from '../../src/dlc/visualRules.ts';
import {
  buildOpenDecision,
  buildOption,
  buildProblem,
  buildRecordSet,
  buildTentativeDecision,
} from './recordBuilders.ts';

function messagesFor(overrides: Partial<RecordSet>): string[] {
  return checkVisuals(buildRecordSet(overrides)).map(
    (finding) => `${finding.severity} ${finding.subject} ${finding.message}`,
  );
}

function buildStory(overrides: Partial<Story> = {}): Story {
  return storySchema.parse({
    says: 'Totals are retyped by hand',
    steps: [
      { id: 'open', who: 'Finance staff', kind: 'person', does: 'Open the invoices' },
      {
        id: 'retype',
        who: 'Finance staff',
        kind: 'person',
        does: 'Retype each total',
        hurts: 'By hand',
      },
    ],
    ...overrides,
  });
}

const CRITERIA = [
  { id: 'familiar', label: 'Familiar to customers' },
  { id: 'private', label: 'Hides our volume' },
];
const rate = (criterion: string) => ({ criterion, rating: 'strong' as const });

test('accepts pictures, samples, and ratings that can be drawn', () => {
  const sample = sampleSchema.parse({ columns: ['Invoice', 'Total'], rows: [['INV-1', '90.00']] });
  const decision = buildOpenDecision({
    today: buildStory(),
    criteria: CRITERIA,
    options: [
      buildOption('a', 'costly', { ratings: CRITERIA.map((c) => rate(c.id)), sample }),
      buildOption('b', 'costly', {
        ratings: CRITERIA.map((c) => rate(c.id)),
        picture: buildStory(),
      }),
    ],
  });

  expect(
    messagesFor({ problems: [buildProblem({ picture: buildStory() })], decisions: [decision] }),
  ).toEqual([]);
});

test('a story cannot repeat a step', () => {
  const [step] = buildStory().steps;
  if (step === undefined) throw new Error('the story has no steps');
  const picture = buildStory({ steps: [step, step] });

  expect(messagesFor({ problems: [buildProblem({ picture })] })).toEqual([
    'error P-001 picture has two steps "open"',
  ]);
});

test('every option rates every declared criterion, once, and no others', () => {
  const decision = buildTentativeDecision({
    criteria: [...CRITERIA, { id: 'familiar', label: 'Familiar again' }],
    options: [
      buildOption('a', 'costly', { ratings: [rate('familiar'), rate('familiar'), rate('cheap')] }),
      buildOption('b', 'costly', { ratings: CRITERIA.map((c) => rate(c.id)) }),
    ],
  });

  expect(messagesFor({ decisions: [decision] })).toEqual([
    'error D-001 declares the criterion "familiar" twice',
    'error D-001 option a rates the criterion "familiar" twice',
    'error D-001 option a rates "cheap", which is not one of the decision\'s criteria',
    'error D-001 option a does not rate private; every option rates every criterion',
  ]);
});

test('a sample row has one cell per column', () => {
  const sample = sampleSchema.parse({
    columns: ['Invoice', 'Total'],
    rows: [['INV-1'], ['a', 'b']],
  });
  const decision = buildTentativeDecision({
    options: [buildOption('a', 'costly', { sample }), buildOption('b', 'costly')],
  });

  expect(messagesFor({ decisions: [decision] })).toEqual([
    'error D-001 option a sample has 1 rows whose cell count differs from its 2 columns',
  ]);
});

test('labels that would not fit a card are rejected when the record is read', () => {
  const [step] = buildStory().steps;
  const tooLong = {
    ...step,
    does: 'Does something that takes far too many words to say on a small card',
  };

  expect(storySchema.safeParse({ says: 'A point', steps: [step, tooLong] }).success).toBe(false);
});

test('a decision put to the user must show its options, not only describe them', () => {
  const sample = sampleSchema.parse({ columns: ['Invoice'], rows: [['INV-1']] });
  const ratings = CRITERIA.map((criterion) => rate(criterion.id));
  const described = buildOpenDecision();
  const shown = buildOpenDecision({
    criteria: CRITERIA,
    options: [
      buildOption('a', 'costly', { ratings, sample }),
      buildOption('b', 'costly', { ratings, picture: buildStory() }),
    ],
  });

  expect(messagesFor({ decisions: [described] })).toEqual([
    'warning D-001 is put to the user without criteria to compare the options on',
    'warning D-001 only describes option a, b; add a picture or a sample to show it',
  ]);
  expect(messagesFor({ decisions: [shown] })).toEqual([]);
  expect(messagesFor({ decisions: [{ ...described, status: 'retired' }] })).toEqual([]);
});
