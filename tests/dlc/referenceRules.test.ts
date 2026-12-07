import { expect, test } from 'bun:test';
import { checkReferences } from '../../src/dlc/referenceRules.ts';
import {
  buildFact,
  buildOpenDecision,
  buildProblem,
  buildRecordSet,
  buildSlice,
  buildTentativeDecision,
} from './recordBuilders.ts';

test('accepts records whose references all resolve', () => {
  const records = buildRecordSet({
    contexts: [buildFact()],
    decisions: [buildTentativeDecision({ restsOn: ['C-001'], hardensAtSlice: 'S-002' })],
    slices: [
      buildSlice({ id: 'S-001', reliesOn: ['D-001'] }),
      buildSlice({ id: 'S-002', dependsOn: ['S-001'] }),
    ],
  });

  expect(checkReferences(records)).toEqual([]);
});

test('reports every reference to a record that does not exist', () => {
  const records = buildRecordSet({
    contexts: [buildFact({ relatesTo: ['P-009'] })],
    decisions: [
      buildOpenDecision({
        problem: 'P-008',
        restsOn: ['C-007'],
        hardensAtSlice: 'S-006',
        supersededBy: 'D-005',
      }),
    ],
    slices: [buildSlice({ problem: 'P-004', dependsOn: ['S-003'], reliesOn: ['D-002'] })],
  });

  const messages = checkReferences(records).map(
    (finding) => `${finding.subject} ${finding.message}`,
  );

  expect(messages).toEqual([
    'C-001 relatesTo refers to unknown P-009',
    'D-001 problem refers to unknown P-008',
    'D-001 restsOn refers to unknown C-007',
    'D-001 hardensAtSlice refers to unknown S-006',
    'D-001 supersededBy refers to unknown D-005',
    'S-001 problem refers to unknown P-004',
    'S-001 dependsOn refers to unknown S-003',
    'S-001 reliesOn refers to unknown D-002',
  ]);
});

test('reports a decision superseded by itself', () => {
  const records = buildRecordSet({ decisions: [buildOpenDecision({ supersededBy: 'D-001' })] });

  expect(checkReferences(records)).toEqual([
    { severity: 'error', subject: 'D-001', message: 'supersededBy refers to itself' },
  ]);
});

test('reports each slice in a dependency cycle but not slices that merely lead into it', () => {
  const records = buildRecordSet({
    slices: [
      buildSlice({ id: 'S-001', dependsOn: ['S-003'] }),
      buildSlice({ id: 'S-002', dependsOn: ['S-001'] }),
      buildSlice({ id: 'S-003', dependsOn: ['S-002'] }),
      buildSlice({ id: 'S-004', dependsOn: ['S-003'] }),
    ],
  });

  const cycleFindings = checkReferences(records);

  expect(cycleFindings.map((finding) => finding.subject)).toEqual(['S-001', 'S-002', 'S-003']);
  expect(cycleFindings[0]?.message).toContain('cycle');
});

test('reports a problem whose parent is missing or that is a part of itself', () => {
  const records = buildRecordSet({
    problems: [
      buildProblem({ id: 'P-001', partOf: 'P-002' }),
      buildProblem({ id: 'P-002', partOf: 'P-001' }),
      buildProblem({ id: 'P-003', partOf: 'P-001' }),
      buildProblem({ id: 'P-004', partOf: 'P-009' }),
    ],
  });

  expect(
    checkReferences(records).map((finding) => `${finding.subject} ${finding.message}`),
  ).toEqual([
    'P-004 partOf refers to unknown P-009',
    'P-001 partOf forms a cycle, so the problem is a part of itself',
    'P-002 partOf forms a cycle, so the problem is a part of itself',
  ]);
});
