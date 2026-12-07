import { describe, expect, test } from 'bun:test';
import {
  buildBoard,
  type DecisionCard,
  selectBoardProblem,
} from '../../src/dlc/board/boardModel.ts';
import { renderComparisonMatrix } from '../../src/dlc/board/decision/comparisonMatrix.ts';
import { renderHardeningTimeline } from '../../src/dlc/board/decision/hardeningTimeline.ts';
import { renderOptionShowcase } from '../../src/dlc/board/decision/optionShowcase.ts';
import { renderRiskTable } from '../../src/dlc/board/decision/riskTable.ts';
import { markupOf, visibleText } from './briefingText.ts';
import { EXAMPLE_TODAY, loadExampleRecords } from './exampleRecords.ts';
import { buildOpenDecision } from './recordBuilders.ts';

async function exampleCard(decisionId: string): Promise<DecisionCard> {
  const records = await loadExampleRecords();
  const board = buildBoard(records, selectBoardProblem(records), EXAMPLE_TODAY);
  const card = board.decisionCards.find((candidate) => candidate.decision.id === decisionId);
  if (card === undefined) throw new Error(`The example has no decision ${decisionId}`);
  return card;
}

describe('option showcase', () => {
  test('shows a sample table per option and marks the recommended one', async () => {
    const markup = markupOf(renderOptionShowcase((await exampleCard('D-001')).decision));

    expect(markup.match(/<figure class="sample/g)).toHaveLength(3);
    expect(markup).toContain('<figure class="sample is-preferred" data-option="a">');
    expect(markup).toContain('<td>INV-2026-0042</td>');
    expect(markup).toContain('<td>x7Kq-93Tb</td>');
    expect(visibleText(renderOptionShowcase((await exampleCard('D-001')).decision))).toContain(
      'a Printed invoice number Recommended Invoice Customer Total',
    );
  });

  test('tells the story of today, then of each option against it', async () => {
    const showcase = renderOptionShowcase((await exampleCard('D-004')).decision);
    const markup = markupOf(showcase);

    expect(markup.match(/<figure class="story">/g)).toHaveLength(3);
    expect(markup).toContain('<div class="story-frame is-preferred" data-option="b">');
    expect(visibleText(showcase)).toContain('b Background job Recommended Works at any size');
    expect(visibleText(showcase)).toContain('Today Totals are retyped by hand Finance staff Open');
    expect(visibleText(showcase)).toContain(
      'a Inside the web request Current choice One click replaces retyping, but the largest customer times out',
    );
    expect(visibleText(showcase)).toContain(
      'Invoice app New Streams the CSV in the same request !',
    );
  });

  test('says once what every option ends, instead of under each', async () => {
    const showcase = renderOptionShowcase((await exampleCard('D-004')).decision);

    expect(markupOf(showcase).match(/Retype each total/g)).toHaveLength(2);
    expect(visibleText(showcase)).toContain('✓ No more, under any option: Retype each total');
    expect(visibleText(showcase)).not.toContain('No more: ');
  });

  test('folds away all but the preferred story when asked to', async () => {
    const markup = markupOf(renderOptionShowcase((await exampleCard('D-004')).decision, false));
    const folded = markup.slice(markup.indexOf('<details class="fold">'));

    expect(folded).toContain('data-option="a"');
    expect(folded).not.toContain('data-option="b"');
  });

  test('is left out when a decision has nothing to show', () => {
    expect(renderOptionShowcase(buildOpenDecision())).toBe(false);
  });
});

test('the comparison matrix rates every option on the same rows', async () => {
  const matrix = renderComparisonMatrix((await exampleCard('D-002')).decision);
  const markup = markupOf(matrix);
  const rowOf = (label: string): string => {
    const start = markup.indexOf(`<th scope="row">${label}</th>`);
    return markup.slice(start, markup.indexOf('</tr>', start));
  };

  expect(rowOf('Easy to import')).toMatch(/data-option="a">\s*<span class="ball ball--strong"/);
  expect(rowOf('Easy to import')).toMatch(/data-option="b">\s*<span class="ball ball--fair"/);
  expect(rowOf('Easy to import')).toContain('<small>Larger files</small>');
  expect(rowOf('Totals cannot be double-counted')).toMatch(
    /data-option="b">\s*<span class="ball ball--weak"/,
  );
  expect(visibleText(matrix)).toContain('a One row per invoice Recommended Totals only');
  expect(visibleText(matrix)).toContain(
    'Effort small medium To undo later Customers save import mappings per column',
  );
});

test('the comparison matrix draws what undoing costs only where the options differ in it', async () => {
  const sameCost = visibleText(renderComparisonMatrix((await exampleCard('D-002')).decision));
  const differingCost = visibleText(renderComparisonMatrix((await exampleCard('D-004')).decision));

  expect(sameCost).not.toContain('Costly to undo');
  expect(differingCost).toContain(
    'To undo later Cheap to undo Move generation behind a job without changing the file. Costly to undo',
  );
});

describe('risk table', () => {
  test("lists every option's risks worst first, with what would be done about each", async () => {
    const text = visibleText(renderRiskTable((await exampleCard('D-001')).decision));

    expect(text).toBe(
      'Risk If you choose Likelihood Impact What would be done about it ' +
        "A later renumbering breaks customers' reconciliation a Printed invoice number Recommended low high " +
        "Freeze the numbering scheme and say so in the export's documentation " +
        'Competitors estimate our volume from sequential IDs b Internal database ID medium medium Nothing planned',
    );
  });

  test('is left out when no option has a risk', () => {
    expect(renderRiskTable(buildOpenDecision())).toBe(false);
  });
});

test('the hardening timeline shows the gate and what undoing costs after it', async () => {
  const text = visibleText(renderHardeningTimeline(await exampleCard('D-001')));

  expect(text).toBe(
    'When this gets harder to change Now: still easy to change When pull request 3 merges Cannot be undone ' +
      'What makes it harder to change: The first customer imports an export.',
  );
  expect(renderHardeningTimeline(await exampleCard('D-003'))).toBe(false);
});
