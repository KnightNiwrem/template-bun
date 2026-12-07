import { expect, test } from 'bun:test';
import { checkBriefingReadiness } from '../../src/dlc/briefingRules.ts';
import { storySchema } from '../../src/dlc/records.ts';
import { loadExampleRecords } from './exampleRecords.ts';
import { buildOpenDecision, buildProblem, buildRecordSet, buildSlice } from './recordBuilders.ts';

const story = storySchema.parse({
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
});
const messagesFor = (records: Parameters<typeof checkBriefingReadiness>[0]): string[] =>
  checkBriefingReadiness(records).map((finding) => `${finding.subject} ${finding.message}`);

test('the worked example can be briefed', async () => {
  expect(checkBriefingReadiness(await loadExampleRecords())).toEqual([]);
});

test('a problem being worked on needs a picture of today and a proposal', () => {
  const records = buildRecordSet({ slices: [buildSlice()] });

  expect(messagesFor(records)).toEqual([
    'P-001 has no picture of how things go today, which is what its briefing opens with',
    'P-001 has decisions or slices but no proposal, so its briefing cannot say what is being built',
  ]);
});

test('a proposal is not expected before there is any work, even in a part', () => {
  const framed = buildRecordSet({ problems: [buildProblem({ picture: story })] });
  const workInPart = buildRecordSet({
    problems: [buildProblem({ picture: story }), buildProblem({ id: 'P-002', partOf: 'P-001' })],
    decisions: [buildOpenDecision({ problem: 'P-002' })],
  });

  expect(messagesFor(framed)).toEqual([]);
  expect(messagesFor(workInPart)).toEqual([
    'P-001 has decisions or slices but no proposal, so its briefing cannot say what is being built',
  ]);
});

test('parts and closed problems are not briefed on their own', () => {
  const records = buildRecordSet({
    problems: [
      buildProblem({ picture: story, proposal: story }),
      buildProblem({ id: 'P-002', partOf: 'P-001' }),
      buildProblem({ id: 'P-003', status: 'resolved' }),
    ],
    slices: [buildSlice({ problem: 'P-002' }), buildSlice({ id: 'S-002', problem: 'P-003' })],
  });

  expect(messagesFor(records)).toEqual([]);
});
