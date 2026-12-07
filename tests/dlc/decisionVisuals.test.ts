import { describe, expect, test } from 'bun:test';
import {
  buildBoard,
  type DecisionCard,
  selectBoardProblem,
} from '../../src/dlc/board/boardModel.ts';
import { renderComparisonMatrix } from '../../src/dlc/board/decision/comparisonMatrix.ts';
import { renderHardeningTimeline } from '../../src/dlc/board/decision/hardeningTimeline.ts';
import { renderOptionShowcase } from '../../src/dlc/board/decision/optionShowcase.ts';
import { renderRiskGrid } from '../../src/dlc/board/decision/riskGrid.ts';
import type { SafeHtml } from '../../src/dlc/board/safeHtml.ts';
import { EXAMPLE_TODAY, loadExampleRecords } from './exampleRecords.ts';
import { buildOpenDecision, buildOption } from './recordBuilders.ts';

async function exampleCard(decisionId: string): Promise<DecisionCard> {
  const records = await loadExampleRecords();
  const board = buildBoard(records, selectBoardProblem(records), EXAMPLE_TODAY);
  const card = board.decisionCards.find((candidate) => candidate.decision.id === decisionId);
  if (card === undefined) throw new Error(`The example has no decision ${decisionId}`);
  return card;
}

function markupOf(part: SafeHtml | false): string {
  return part === false ? '' : part.markup;
}

/** Collapses layout whitespace so assertions can quote visible text. */
function visibleText(part: SafeHtml | false): string {
  return markupOf(part)
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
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
    expect(markup).toContain('<div class="story-frame is-preferred" data-option="a">');
    expect(visibleText(showcase)).toContain('Today Totals are retyped by hand Finance staff Open');
    expect(visibleText(showcase)).toContain(
      'a Inside the web request Current choice One click replaces retyping, but the largest customer times out',
    );
    expect(visibleText(showcase)).toContain(
      'Invoice app New Streams the CSV in the same request !',
    );
    expect(markup.match(/Gone: Retype each total/g)).toHaveLength(2);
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
  expect(visibleText(matrix)).toContain('Effort small medium To undo later Costly to undo');
});

describe('risk grid', () => {
  test('plots each risk by likelihood and impact and names it beside the grid', async () => {
    const grid = renderRiskGrid((await exampleCard('D-001')).decision);

    // a1 is low likelihood, high impact: left column, top row.
    expect(markupOf(grid)).toMatch(/data-option="a">\s*<circle cx="31" cy="23"/);
    // b1 is medium likelihood, medium impact: the centre cell.
    expect(markupOf(grid)).toMatch(/data-option="b">\s*<circle cx="77" cy="69"/);
    expect(visibleText(grid)).toContain(
      'a1 A later renumbering breaks customers&#39; reconciliation',
    );
    expect(visibleText(grid)).toContain('b1 Competitors estimate our volume');
  });

  test('steps markers sideways when risks share a cell, and is left out without risks', () => {
    const risk = { risk: 'It breaks', likelihood: 'high', impact: 'low' } as const;
    const crowded = buildOpenDecision({
      options: [buildOption('a', 'costly', { risks: [risk, risk] }), buildOption('b', 'costly')],
    });

    expect(markupOf(renderRiskGrid(crowded))).toContain('<circle cx="123" cy="115"');
    expect(markupOf(renderRiskGrid(crowded))).toContain('<circle cx="143" cy="115"');
    expect(renderRiskGrid(buildOpenDecision())).toBe(false);
  });
});

test('the hardening timeline shows the gate and what undoing costs after it', async () => {
  const text = visibleText(renderHardeningTimeline(await exampleCard('D-001')));

  expect(text).toBe(
    'When this gets harder to change Now: still easy to change When S-003 merges Cannot be undone The first customer imports an export.',
  );
  expect(renderHardeningTimeline(await exampleCard('D-003'))).toBe(false);
});
