import { describe, expect, test } from 'bun:test';
import { checkLifecycleRules } from '../../src/dlc/lifecycleRules.ts';
import type { RecordSet } from '../../src/dlc/records.ts';
import {
  buildFact,
  buildOpenDecision,
  buildOption,
  buildProblem,
  buildRecordSet,
  buildSlice,
  buildTentativeDecision,
} from './recordBuilders.ts';

const TODAY = '2026-12-07';

function findingsFor(overrides: Partial<RecordSet>): string[] {
  return checkLifecycleRules(buildRecordSet(overrides), TODAY).map(
    (finding) => `${finding.severity} ${finding.subject} ${finding.message}`,
  );
}

describe('open decisions', () => {
  test('a costly decision with a recommendation is ready to ask', () => {
    expect(findingsFor({ decisions: [buildOpenDecision()] })).toEqual([]);
  });

  test('must come with a recommendation and its rationale', () => {
    const decision = buildOpenDecision({ recommended: undefined, rationale: undefined });

    expect(findingsFor({ decisions: [decision] })).toEqual([
      'error D-001 needs recommended, rationale so the user confirms a recommendation instead of choosing from a menu',
    ]);
  });

  test('must not already record a choice', () => {
    const decision = buildOpenDecision({ chosen: 'a' });

    expect(findingsFor({ decisions: [decision] })).toEqual([
      'error D-001 is open but records a choice; set its status to tentative',
    ]);
  });

  test('should not hold work when the recommended option is cheap to change', () => {
    const options = [buildOption('a', 'cheap'), buildOption('b', 'irreversible')];

    expect(findingsFor({ decisions: [buildOpenDecision({ options })] })).toEqual([
      'warning D-001 is cheap to change: decide it and record it as tentative, or give mustAskBecause',
    ]);
    expect(
      findingsFor({
        decisions: [buildOpenDecision({ options, mustAskBecause: 'Wording is visible to users.' })],
      }),
    ).toEqual([]);
  });
});

describe('decisions in force', () => {
  test('a tentative decision records who chose what, when, and when to reopen it', () => {
    const decision = buildTentativeDecision({
      chosen: undefined,
      decidedBy: undefined,
      decidedOn: undefined,
      revisitWhen: [],
    });

    expect(findingsFor({ decisions: [decision] })).toEqual([
      'error D-001 needs chosen, decidedBy, decidedOn once it is decided',
      'error D-001 needs a revisitWhen condition so later readers know when to reopen it',
    ]);
  });

  test('the agent may decide only what is cheap to reverse and not reserved for the user', () => {
    const cheapOptions = [buildOption('a', 'trivial'), buildOption('b', 'cheap')];

    expect(
      findingsFor({
        decisions: [buildTentativeDecision({ decidedBy: 'agent', options: cheapOptions })],
      }),
    ).toEqual([]);
    expect(findingsFor({ decisions: [buildTentativeDecision({ decidedBy: 'agent' })] })).toEqual([
      'error D-001 was decided by the agent but is costly to reverse; ask the user',
    ]);
    expect(
      findingsFor({
        decisions: [
          buildTentativeDecision({
            decidedBy: 'agent',
            options: cheapOptions,
            mustAskBecause: 'Wording is visible to users.',
          }),
        ],
      }),
    ).toEqual([
      'error D-001 was decided by the agent although mustAskBecause reserves it for the user',
    ]);
  });

  test('only the user can make a decision firm, and must say why', () => {
    const decision = buildTentativeDecision({ status: 'firm', decidedBy: 'agent' });

    expect(findingsFor({ decisions: [decision] })).toEqual([
      'error D-001 needs firmBecause before it can bind later work',
      'error D-001 can only be made firm by the user',
    ]);
  });

  test('a superseded decision names its successor', () => {
    const decision = buildTentativeDecision({ status: 'superseded' });

    expect(findingsFor({ decisions: [decision] })).toEqual([
      'error D-001 needs supersededBy to name the decision now in force',
    ]);
  });

  test('chosen and recommended must name existing, distinct options', () => {
    const decision = buildTentativeDecision({
      options: [buildOption('a'), buildOption('a')],
      recommended: 'c',
    });

    expect(findingsFor({ decisions: [decision] })).toEqual([
      'error D-001 has two options with the same key',
      'error D-001 recommended refers to unknown option "c"',
    ]);
  });

  test('a hardening slice needs the event that makes the decision costlier', () => {
    const decision = buildTentativeDecision({ hardensAtSlice: 'S-001' });

    expect(findingsFor({ decisions: [decision], slices: [buildSlice()] })).toEqual([
      'error D-001 needs hardensWhen to say what makes it costlier after hardensAtSlice',
    ]);
  });
});

describe('decisions whose ground has moved', () => {
  test('need re-confirmation when the review date has passed', () => {
    const due = buildTentativeDecision({ reviewBy: '2026-12-06' });
    const notYetDue = buildTentativeDecision({ id: 'D-002', reviewBy: TODAY });

    expect(findingsFor({ decisions: [due, notYetDue] })).toEqual([
      'warning D-001 needs re-confirmation: its review date 2026-12-06 has passed',
    ]);
  });

  test('need re-confirmation when context they rest on or their problem is invalidated', () => {
    const records = {
      problems: [buildProblem({ status: 'invalidated' })],
      contexts: [buildFact({ status: 'invalidated' }), buildFact({ id: 'C-002' })],
      decisions: [
        buildTentativeDecision({
          status: 'firm',
          firmBecause: 'Contract signed.',
          restsOn: ['C-001', 'C-002'],
        }),
      ],
    };

    expect(findingsFor(records)).toEqual([
      'warning D-001 needs re-confirmation: it rests on C-001, which has been invalidated',
      'warning D-001 needs re-confirmation: its problem P-001 has been invalidated',
    ]);
  });

  test('superseded decisions are history and are left alone', () => {
    const decision = buildTentativeDecision({
      status: 'superseded',
      supersededBy: 'D-002',
      reviewBy: '2020-01-01',
    });

    expect(findingsFor({ decisions: [decision] })).toEqual([]);
  });
});

describe('slices', () => {
  test('are flagged by estimated size until they merge', () => {
    const slices = [
      buildSlice({ id: 'S-001', estimatedLines: 500 }),
      buildSlice({ id: 'S-002', estimatedLines: 501 }),
      buildSlice({ id: 'S-003', estimatedLines: 1001 }),
      buildSlice({ id: 'S-004', estimatedLines: 1001, status: 'merged' }),
      buildSlice({ id: 'S-005', estimatedLines: 1001, status: 'dropped' }),
    ];

    expect(findingsFor({ slices })).toEqual([
      'warning S-002 estimates 501 lines, above the 500-line yellow flag; consider splitting it',
      'error S-003 estimates 1001 lines, above the 1000-line red flag; split it',
    ]);
  });

  test('wait for open decisions and must not be built on them', () => {
    const records = {
      decisions: [buildOpenDecision()],
      slices: [
        buildSlice({ id: 'S-001', reliesOn: ['D-001'] }),
        buildSlice({ id: 'S-002', reliesOn: ['D-001'], status: 'in-progress' }),
      ],
    };

    expect(findingsFor(records)).toEqual([
      'warning S-001 is blocked until D-001 is answered',
      'error S-002 is in-progress but relies on D-001, which is still open',
    ]);
  });

  test('are flagged when what they stand on is no longer in force', () => {
    const records = {
      problems: [buildProblem({ status: 'resolved' })],
      decisions: [buildTentativeDecision({ status: 'retired' })],
      slices: [
        buildSlice({ id: 'S-001', status: 'dropped' }),
        buildSlice({ id: 'S-002', dependsOn: ['S-001'], reliesOn: ['D-001'] }),
        buildSlice({ id: 'S-003', dependsOn: ['S-001'], reliesOn: ['D-001'], status: 'merged' }),
      ],
    };

    expect(findingsFor(records)).toEqual([
      'warning S-002 relies on D-001, which is retired',
      'warning S-002 depends on S-001, which was dropped',
      'warning S-002 is still planned although its problem is resolved',
    ]);
  });
});
