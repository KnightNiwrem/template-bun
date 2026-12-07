import { expect, test } from 'bun:test';
import { workHeldUpBy } from '../../src/dlc/board/asks.ts';
import { type Board, buildBoard, selectBoardProblem } from '../../src/dlc/board/boardModel.ts';
import { renderDecisionCard } from '../../src/dlc/board/decisionCards.ts';
import { markupOf, visibleText } from './briefingText.ts';
import { EXAMPLE_TODAY, loadExampleRecords } from './exampleRecords.ts';

async function exampleCardMarkup(decisionId: string): Promise<string> {
  const records = await loadExampleRecords();
  const board: Board = buildBoard(records, selectBoardProblem(records), EXAMPLE_TODAY);
  const card = board.decisionCards.find((candidate) => candidate.decision.id === decisionId);
  if (card === undefined) throw new Error(`The example has no decision ${decisionId}`);
  return markupOf(renderDecisionCard(card, workHeldUpBy(board, card)));
}

test('a decision leads with the recommendation, then shows why, then says how to answer', async () => {
  const markup = await exampleCardMarkup('D-001');
  const text = visibleText(markup);
  const positionOf = (fragment: string): number => markup.indexOf(fragment);

  expect(markup).toContain('id="D-001"');
  expect(text).toStartWith(
    'Identifier in exported invoices Cannot be undone ' +
      'Which identifier should each exported invoice carry? ' +
      'Recommendation a Printed invoice number ' +
      'Every option is permanent once a customer imports a file, so use the identifier they already rely on. ' +
      'Confidence high',
  );
  expect(positionOf('class="recommendation"')).toBeLessThan(positionOf('class="showcase"'));
  expect(positionOf('class="showcase"')).toBeLessThan(positionOf('class="matrix"'));
  expect(positionOf('class="matrix"')).toBeLessThan(positionOf('class="risks"'));
  expect(positionOf('class="risks"')).toBeLessThan(positionOf('class="hardening"'));
  expect(text).toContain(
    'Until you answer, this cannot start: Enable export for customers; Per-line-item export file',
  );
  expect(markup).not.toContain('<details');
  expect(text).toContain(
    'Rests on this assumption: The accounting tools our customers use can import CSV files.',
  );
  expect(text).toEndWith('To answer, reply in the chat: D-001 a (or b, c)');
});

test('a choice that is cheap to undo opens only the preferred story and folds the rest', async () => {
  const markup = await exampleCardMarkup('D-004');
  const beforeFold = markup.slice(0, markup.indexOf('<details class="fold">'));

  expect(beforeFold.match(/<figure class="story">/g)).toHaveLength(2);
  expect(visibleText(beforeFold)).toContain('a Inside the web request Current choice');
  expect(beforeFold).not.toContain('class="matrix"');
  expect(visibleText(markup)).toContain('How it would go under the other option');
  expect(visibleText(markup)).toContain('Compare all 2 options, and their risks');
  expect(markup).toContain('class="matrix"');
  expect(markup.match(/<figure class="story">/g)).toHaveLength(3);
});

test('a decision to re-confirm says what moved, shows the current choice, and offers to keep it', async () => {
  const text = visibleText(await exampleCardMarkup('D-004'));

  expect(text).toContain('This was decided earlier, and the ground under it has moved:');
  expect(text).toContain('it rests on C-006, which has been invalidated');
  expect(text).toContain('Chosen by you on 2026-11-05 a Inside the web request');
  expect(text).not.toContain('Recommended');
  expect(text).toContain(
    'Rests on this assumption: No customer has more than 5,000 invoices in a month. No longer true',
  );
  expect(text).toEndWith('To answer, reply in the chat: D-004 keep (or b)');
});
