import { expect, test } from 'bun:test';
import { workHeldUpBy } from '../../src/dlc/board/asks.ts';
import { type Board, buildBoard, selectBoardProblem } from '../../src/dlc/board/boardModel.ts';
import { renderDecisionCard } from '../../src/dlc/board/decisionCards.ts';
import { markupOf, visibleText } from './briefingText.ts';
import { EXAMPLE_TODAY, loadExampleRecords } from './exampleRecords.ts';
import {
  buildOpenDecision,
  buildOption,
  buildProblem,
  buildRecordSet,
  buildTentativeDecision,
} from './recordBuilders.ts';

function cardMarkup(board: Board, decisionId: string): string {
  const card = board.decisionCards.find((candidate) => candidate.decision.id === decisionId);
  if (card === undefined) throw new Error(`The board has no decision ${decisionId}`);
  return markupOf(renderDecisionCard(card, workHeldUpBy(board, card)));
}

async function exampleCardMarkup(decisionId: string): Promise<string> {
  const records = await loadExampleRecords();
  return cardMarkup(buildBoard(records, selectBoardProblem(records), EXAMPLE_TODAY), decisionId);
}

test('a decision is shown as pictures in order: the options, their trade-offs, the risks, when it hardens', async () => {
  const markup = await exampleCardMarkup('D-001');
  const positionOf = (fragment: string): number => markup.indexOf(fragment);

  expect(markup).toContain('id="D-001"');
  expect(positionOf('class="explorer"')).toBeLessThan(positionOf('class="profile"'));
  expect(positionOf('class="profile"')).toBeLessThan(positionOf('class="risks"'));
  expect(positionOf('class="risks"')).toBeLessThan(positionOf('class="hardening"'));
  expect(visibleText(markup)).toContain(
    'Until you answer, this cannot start: Enable export for customers; Per-line-item export file',
  );
  expect(visibleText(markup)).not.toContain('Which identifier should each exported invoice carry?');
});

test('a choice that is hard to undo shows its risks open and folds the table and what it stands on', async () => {
  const markup = await exampleCardMarkup('D-001');
  const fold = markup.slice(markup.indexOf('<details class="fold">'));

  expect(markup.match(/<details/g)).toHaveLength(1);
  expect(markup.indexOf('class="risks"')).toBeLessThan(markup.indexOf('<details'));
  expect(visibleText(fold)).toStartWith(
    'What this stands on, and the comparison as a table ' +
      'The recommendation: Printed invoice number ' +
      'assumption The accounting tools our customers use can import CSV files. Not yet proven. Confidence: medium.',
  );
  expect(fold).toContain('class="matrix"');
});

test('a choice that is cheap to undo leaves the risks one step further in', () => {
  const decision = buildOpenDecision({
    options: [
      buildOption('a', 'cheap', {
        risks: [{ risk: 'Customers miss the button', likelihood: 'low', impact: 'low' }],
      }),
      buildOption('b'),
    ],
    mustAskBecause: 'It changes what customers see.',
  });
  const records = buildRecordSet({ decisions: [decision] });
  const markup = cardMarkup(buildBoard(records, buildProblem(), EXAMPLE_TODAY), 'D-001');
  const beforeFold = markup.slice(0, markup.indexOf('<details class="fold">'));

  expect(beforeFold).toContain('class="profile"');
  expect(beforeFold).not.toContain('class="risks"');
  expect(visibleText(markup)).toContain(
    'The risks, what this stands on, and the comparison as a table What could go wrong',
  );
  expect(visibleText(markup)).toContain(
    'Asked of you although it is cheap to undo: It changes what customers see.',
  );
});

test('a decision whose ground has moved leads with what it stood on and what gave way', async () => {
  const markup = await exampleCardMarkup('D-004');
  const text = visibleText(markup);

  expect(text).toStartWith(
    'This was decided earlier, and the ground under it has moved. ' +
      'The choice made on 2026-11-05: Inside the web request ' +
      'constraint Invoice data, including exported files, must be stored and processed in the EU region. ' +
      'assumption No customer has more than 5,000 invoices in a month. No longer true',
  );
  expect(markup.match(/class="foundation"/g)).toHaveLength(1);
  expect(text).toContain(
    'Why this one: The largest customer has 61,000 invoices a month, more than a web request can stream before it times out.',
  );
  expect(text).toContain(
    'Built on the current choice, so changing it means rework there: Export endpoint behind a feature flag',
  );
});

test('a decision says how things go today in a sentence, and leaves the drawing to the problem', async () => {
  const markup = await exampleCardMarkup('D-004');

  expect(visibleText(markup)).toContain('Today: Totals are retyped by hand');
  expect(markup.match(/<svg class="flow"/g)).toHaveLength(2);
});

test('a decision due another look says so, and offers to keep the choice', () => {
  const decision = buildTentativeDecision({ reviewBy: '2026-11-30' });
  const records = buildRecordSet({ decisions: [decision] });
  const text = visibleText(cardMarkup(buildBoard(records, buildProblem(), EXAMPLE_TODAY), 'D-001'));

  expect(text).toStartWith(
    'This was decided earlier, and the ground under it has moved. ' +
      'It was due to be looked at again by 2026-11-30.',
  );
  expect(text).toContain('To choose it, reply D-001 keep');
});
