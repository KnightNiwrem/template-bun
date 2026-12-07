import { expect, test } from 'bun:test';
import { checkTextBudgets, TEXT_BUDGET_CHARACTERS } from '../../src/dlc/textBudgetRules.ts';
import {
  buildFact,
  buildOpenDecision,
  buildOption,
  buildProblem,
  buildRecordSet,
  buildSlice,
} from './recordBuilders.ts';

const textOfLength = (length: number): string => 'x'.repeat(length);

test('accepts text exactly at its budget', () => {
  const records = buildRecordSet({
    problems: [buildProblem({ statement: textOfLength(TEXT_BUDGET_CHARACTERS.problemStatement) })],
    decisions: [
      buildOpenDecision({ question: textOfLength(TEXT_BUDGET_CHARACTERS.decisionQuestion) }),
    ],
  });

  expect(checkTextBudgets(records)).toEqual([]);
});

test('warns about each sentence that would turn the board into a wall of text', () => {
  const records = buildRecordSet({
    problems: [buildProblem({ title: textOfLength(61), statement: textOfLength(241) })],
    contexts: [buildFact({ statement: textOfLength(201) })],
    decisions: [
      buildOpenDecision({
        question: textOfLength(121),
        rationale: textOfLength(141),
        hardensWhen: textOfLength(91),
        options: [
          buildOption('a', 'costly', {
            summary: textOfLength(101),
            reversal: { cost: 'costly', how: textOfLength(111) },
            risks: [{ risk: textOfLength(81), likelihood: 'low', impact: 'low' }],
          }),
          buildOption('b', 'costly'),
        ],
      }),
    ],
    slices: [buildSlice({ outcome: textOfLength(141), reviewFocus: [textOfLength(151)] })],
  });

  expect(
    checkTextBudgets(records).map(
      (finding) => `${finding.severity} ${finding.subject} ${finding.message}`,
    ),
  ).toEqual([
    'warning P-001 title is 61 characters; keep it within 60 so the board can be scanned',
    'warning P-001 statement is 241 characters; keep it within 240 so the board can be scanned',
    'warning C-001 statement is 201 characters; keep it within 200 so the board can be scanned',
    'warning D-001 question is 121 characters; keep it within 120 so the board can be scanned',
    'warning D-001 rationale is 141 characters; keep it within 140 so the board can be scanned',
    'warning D-001 hardensWhen is 91 characters; keep it within 90 so the board can be scanned',
    'warning D-001 option a summary is 101 characters; keep it within 100 so the board can be scanned',
    'warning D-001 option a reversal.how is 111 characters; keep it within 110 so the board can be scanned',
    'warning D-001 option a risk is 81 characters; keep it within 80 so the board can be scanned',
    'warning S-001 outcome is 141 characters; keep it within 140 so the board can be scanned',
    'warning S-001 reviewFocus is 151 characters; keep it within 150 so the board can be scanned',
  ]);
});
