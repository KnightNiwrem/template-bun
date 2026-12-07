import { expect, test } from 'bun:test';
import {
  buildBoard,
  type DecisionCard,
  selectBoardProblem,
} from '../../src/dlc/board/boardModel.ts';
import { renderDecisionCard } from '../../src/dlc/board/decisionCards.ts';
import { EXAMPLE_TODAY, loadExampleRecords } from './exampleRecords.ts';

async function exampleCard(decisionId: string): Promise<DecisionCard> {
  const records = await loadExampleRecords();
  const board = buildBoard(records, selectBoardProblem(records), EXAMPLE_TODAY);
  const card = board.decisionCards.find((candidate) => candidate.decision.id === decisionId);
  if (card === undefined) throw new Error(`The example has no decision ${decisionId}`);
  return card;
}

/** Collapses the template's layout whitespace so assertions can quote visible text. */
function visibleText(markup: string): string {
  return markup
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

test('an unanswered decision shows its stakes, options, recommendation, and how to answer', async () => {
  const markup = renderDecisionCard(await exampleCard('D-001')).markup;
  const text = visibleText(markup);

  expect(markup).toContain('id="D-001"');
  expect(text).toContain('D-001 Identifier in exported invoices Cannot be undone');
  expect(text).toContain('Holds up S-003');
  expect(text).toContain(
    'Gets harder to change when The first customer imports an export into their accounting software. That happens when S-003 merges.',
  );
  expect(text).toContain('a Printed invoice number Recommended');
  expect(text).not.toContain('Internal database ID Recommended');
  expect(text).toContain('Likelihood low Impact high');
  expect(text).toContain('Effort small');
  expect(text).toContain('Recommendation: a. Every option becomes permanent');
  expect(text).toContain('Confidence high');
  expect(text).toContain('C-003 assumption The accounting tools our customers use can import CSV');
  expect(text).toContain('To answer, reply D-001 a (or b, c), or say what is missing.');
});

test('a decision to re-confirm shows why, the current choice, and offers to keep it', async () => {
  const text = visibleText(renderDecisionCard(await exampleCard('D-004')).markup);

  expect(text).toContain('The ground under this decision has moved:');
  expect(text).toContain('it rests on C-006, which has been invalidated');
  expect(text).toContain('a Inside the web request Current choice');
  expect(text).not.toContain('Recommended');
  expect(text).toContain('Chosen a on 2026-11-05 by you.');
  expect(text).toContain('No customer has more than 5,000 invoices in a month. No longer true');
  expect(text).toContain('To answer, reply D-004 keep (or b), or say what is missing.');
});
