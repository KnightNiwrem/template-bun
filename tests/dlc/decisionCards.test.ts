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

test('a decision leads with the recommendation and its main risk, shows why, then says how to answer', async () => {
  const markup = await exampleCardMarkup('D-001');
  const text = visibleText(markup);
  const positionOf = (fragment: string): number => markup.indexOf(fragment);

  expect(markup).toContain('id="D-001"');
  expect(text).toStartWith(
    'Recommendation a Printed invoice number ' +
      'Every option is permanent once a customer imports a file, so use the identifier they already rely on. ' +
      'Confidence: high. ' +
      "Main risk: A later renumbering breaks customers' reconciliation. " +
      "What would be done about it: Freeze the numbering scheme and say so in the export's documentation. " +
      'Until you answer, this cannot start: Enable export for customers; Per-line-item export file',
  );
  expect(text).not.toContain('Which identifier should each exported invoice carry?');
  expect(positionOf('class="recommendation"')).toBeLessThan(positionOf('class="showcase"'));
  expect(positionOf('class="showcase"')).toBeLessThan(positionOf('class="matrix"'));
  expect(positionOf('class="matrix"')).toBeLessThan(positionOf('class="hardening"'));
  expect(text).toEndWith('To answer, reply to the agent: D-001 a (or b, c)');
});

test('a choice that is hard to undo shows the comparison open and folds only the risks and basis', async () => {
  const markup = await exampleCardMarkup('D-001');
  const fold = markup.slice(markup.indexOf('<details class="fold">'));

  expect(markup.match(/<details/g)).toHaveLength(1);
  expect(markup.indexOf('class="matrix"')).toBeLessThan(markup.indexOf('<details'));
  expect(visibleText(fold)).toStartWith('Every risk, and what this rests on Risk If you choose');
  expect(visibleText(fold)).toContain(
    'Rests on this assumption: The accounting tools our customers use can import CSV files.',
  );
  expect(markup).not.toContain('class="options"');
});

test('a choice that is cheap to undo names every option in a line and folds the comparison', () => {
  const decision = buildOpenDecision({
    options: [buildOption('a'), buildOption('b')],
    mustAskBecause: 'It changes what customers see.',
  });
  const records = buildRecordSet({ decisions: [decision] });
  const markup = cardMarkup(buildBoard(records, buildProblem(), EXAMPLE_TODAY), 'D-001');
  const beforeFold = markup.slice(0, markup.indexOf('<details class="fold">'));

  expect(visibleText(beforeFold)).toBe(
    'Recommendation a Option a It matches what finance staff already import. ' +
      'a Option a Recommended Do it the a way. b Option b Do it the b way.',
  );
  expect(visibleText(markup)).toContain('Compare the 2 options side by side');
  expect(visibleText(markup)).toContain(
    'What this rests on Asked of you although it is cheap to undo: It changes what customers see.',
  );
});

test('a decision whose ground has moved says what moved and what is advised now', async () => {
  const text = visibleText(await exampleCardMarkup('D-004'));

  expect(text).toStartWith(
    'This was decided earlier, and the ground under it has moved: ' +
      'It assumed this, which is no longer true: No customer has more than 5,000 invoices in a month. ' +
      'Now recommended instead b Background job ' +
      'The largest customer has 61,000 invoices a month, more than a web request can stream before it times out.',
  );
  expect(text).toContain('a Inside the web request Current choice');
  expect(text).toContain(
    'Rests on this assumption: No customer has more than 5,000 invoices in a month. No longer true',
  );
  expect(text).toEndWith('To answer, reply to the agent: D-004 b (or keep)');
});

test('a decision due another look is shown as chosen, and offers to keep it', () => {
  const decision = buildTentativeDecision({ reviewBy: '2026-11-30' });
  const records = buildRecordSet({ decisions: [decision] });
  const text = visibleText(cardMarkup(buildBoard(records, buildProblem(), EXAMPLE_TODAY), 'D-001'));

  expect(text).toStartWith(
    'This was decided earlier, and the ground under it has moved: ' +
      'It was due to be looked at again by 2026-11-30. ' +
      'Chosen by you on 2026-11-03 a Option a',
  );
  expect(text).toEndWith('To answer, reply to the agent: D-001 keep (or b)');
});
