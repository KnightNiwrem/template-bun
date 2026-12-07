import { expect, test } from 'bun:test';
import {
  type Diagram,
  diagramSchema,
  type RecordSet,
  sampleSchema,
} from '../../src/dlc/records.ts';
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

function buildDiagram(overrides: Partial<Diagram> = {}): Diagram {
  return diagramSchema.parse({
    nodes: [
      { id: 'staff', label: 'Finance staff', kind: 'actor' },
      { id: 'app', label: 'Invoice app' },
    ],
    links: [{ from: 'staff', to: 'app', label: 'reads totals', pain: true }],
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
    today: buildDiagram(),
    criteria: CRITERIA,
    options: [
      buildOption('a', 'costly', { ratings: CRITERIA.map((c) => rate(c.id)), sample }),
      buildOption('b', 'costly', {
        ratings: CRITERIA.map((c) => rate(c.id)),
        picture: buildDiagram(),
      }),
    ],
  });

  expect(
    messagesFor({ problems: [buildProblem({ picture: buildDiagram() })], decisions: [decision] }),
  ).toEqual([]);
});

test('a picture cannot repeat a node or link to one that is missing', () => {
  const picture = buildDiagram({
    nodes: [
      { id: 'app', label: 'Invoice app', kind: 'step', pain: false },
      { id: 'app', label: 'Invoice app again', kind: 'step', pain: false },
    ],
    links: [{ from: 'app', to: 'ledger', pain: false }],
  });

  expect(messagesFor({ problems: [buildProblem({ picture })] })).toEqual([
    'error P-001 picture has two nodes "app"',
    'error P-001 picture links to "ledger", which is not one of its nodes',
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

test('labels that would not fit a drawing are rejected when the record is read', () => {
  const tooLong = { id: 'app', label: 'A label that goes on for far longer than a box can hold' };

  expect(diagramSchema.safeParse({ nodes: [tooLong, tooLong], links: [] }).success).toBe(false);
});

test('a decision put to the user must show its options, not only describe them', () => {
  const sample = sampleSchema.parse({ columns: ['Invoice'], rows: [['INV-1']] });
  const ratings = CRITERIA.map((criterion) => rate(criterion.id));
  const described = buildOpenDecision();
  const shown = buildOpenDecision({
    criteria: CRITERIA,
    options: [
      buildOption('a', 'costly', { ratings, sample }),
      buildOption('b', 'costly', { ratings, picture: buildDiagram() }),
    ],
  });

  expect(messagesFor({ decisions: [described] })).toEqual([
    'warning D-001 is put to the user without criteria to compare the options on',
    'warning D-001 only describes option a, b; add a picture or a sample to show it',
  ]);
  expect(messagesFor({ decisions: [shown] })).toEqual([]);
  expect(messagesFor({ decisions: [{ ...described, status: 'retired' }] })).toEqual([]);
});
