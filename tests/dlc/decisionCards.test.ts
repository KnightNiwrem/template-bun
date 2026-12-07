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

test('an unanswered decision shows before it tells, and ends with how to answer', async () => {
  const markup = renderDecisionCard(await exampleCard('D-001')).markup;
  const text = visibleText(markup);
  const positionOf = (fragment: string): number => markup.indexOf(fragment);

  expect(markup).toContain('id="D-001"');
  expect(text).toStartWith(
    'D-001 Identifier in exported invoices Cannot be undone Which identifier',
  );
  expect(positionOf('class="showcase"')).toBeGreaterThan(0);
  expect(positionOf('class="showcase"')).toBeLessThan(positionOf('class="matrix"'));
  expect(positionOf('class="matrix"')).toBeLessThan(positionOf('class="risks"'));
  expect(positionOf('class="risks"')).toBeLessThan(positionOf('class="hardening"'));
  expect(positionOf('class="hardening"')).toBeLessThan(positionOf('class="recommendation"'));
  expect(text).toContain('Recommendation: a. Every option is permanent');
  expect(text).toContain('Confidence high');
  expect(text).toContain('Holds up S-003 Rests on C-003 assumption');
  expect(text).toEndWith('Reply D-001 a (or b, c)');
});

test('a decision to re-confirm says what moved, shows the current choice, and offers to keep it', async () => {
  const text = visibleText(renderDecisionCard(await exampleCard('D-004')).markup);

  expect(text).toContain('The ground under this decision has moved:');
  expect(text).toContain('it rests on C-006, which has been invalidated');
  expect(text).toContain('a Inside the web request Current choice');
  expect(text).not.toContain('Recommended');
  expect(text).toContain('Chosen a on 2026-11-05 by you.');
  expect(text).toContain(
    'Rests on C-006 assumption No customer has more than 5,000 invoices in a month. No longer true',
  );
  expect(text).toEndWith('Reply D-004 keep (or b)');
});
