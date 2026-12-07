import { describe, expect, test } from 'bun:test';
import { type Board, buildBoard, selectBoardProblem } from '../../src/dlc/board/boardModel.ts';
import { renderComparisonMatrix } from '../../src/dlc/board/decision/comparisonMatrix.ts';
import { renderFoundation } from '../../src/dlc/board/decision/foundation.ts';
import { renderHardeningTimeline } from '../../src/dlc/board/decision/hardeningTimeline.ts';
import { renderOptionExplorer } from '../../src/dlc/board/decision/optionExplorer.ts';
import { renderRiskGrid } from '../../src/dlc/board/decision/riskGrid.ts';
import { renderTradeoffProfile } from '../../src/dlc/board/decision/tradeoffProfile.ts';
import { renderDecisionMap } from '../../src/dlc/board/decisionMap.ts';
import { markupOf, visibleText } from './briefingText.ts';
import { EXAMPLE_TODAY, loadExampleRecords } from './exampleRecords.ts';
import {
  buildOpenDecision,
  buildOption,
  buildProblem,
  buildRecordSet,
  buildTentativeDecision,
} from './recordBuilders.ts';

async function exampleBoard(): Promise<Board> {
  const records = await loadExampleRecords();
  return buildBoard(records, selectBoardProblem(records), EXAMPLE_TODAY);
}

async function exampleCard(decisionId: string) {
  const card = (await exampleBoard()).decisionCards.find(
    (candidate) => candidate.decision.id === decisionId,
  );
  if (card === undefined) throw new Error(`The example has no decision ${decisionId}`);
  return card;
}

/** The x position of each lettered marker in a profile, by option key, in row order. */
function markerPositions(markup: string, optionKey: string): number[] {
  const pattern = new RegExp(
    `<g class="profile__marker" data-option="${optionKey}">[\\s\\S]*?<circle cx="([\\d.]+)"`,
    'g',
  );
  return [...markup.matchAll(pattern)].map((match) => Number(match[1]));
}

describe('option explorer', () => {
  test('offers every option as a pick, with the proposed one picked to begin with', async () => {
    const markup = markupOf(renderOptionExplorer((await exampleCard('D-001')).decision));
    const picks = [
      ...markup.matchAll(/<input type="radio" name="D-001-option" value="(\w)"\s*(checked)?/g),
    ];

    expect(picks.map((pick) => [pick[1], pick[2] === 'checked'])).toEqual([
      ['a', true],
      ['b', false],
      ['c', false],
    ]);
    expect(markup.match(/<section class="explorer__panel" data-option=/g)).toHaveLength(3);
  });

  test('a panel says what the option is, what it takes, and the reply that chooses it', async () => {
    const text = visibleText(renderOptionExplorer((await exampleCard('D-001')).decision));

    expect(text).toContain(
      'a Printed invoice number Recommended The number already printed on invoice PDFs. ' +
        'Why this one: Every option is permanent once a customer imports a file, so use the identifier they already rely on. ' +
        'Confidence: high. Effort small To undo it later Cannot be undone ' +
        'Customers key their accounting records on it; imported files cannot be recalled. ' +
        'To choose it, reply D-001 a',
    );
    expect(text).toContain('b Internal database ID The numeric primary key. Effort small');
    expect(text.match(/Why this one/g)).toHaveLength(1);
  });

  test('shows a sample of what each option produces, side by side', async () => {
    const markup = markupOf(renderOptionExplorer((await exampleCard('D-001')).decision));

    expect(markup.match(/<figure class="sample" data-option=/g)).toHaveLength(3);
    expect(markup).toContain('<td>INV-2026-0042</td>');
    expect(markup).toContain('<td>x7Kq-93Tb</td>');
  });

  test('draws how things would go under each option, against today', async () => {
    const decision = (await exampleCard('D-004')).decision;
    const text = visibleText(renderOptionExplorer(decision));

    expect(text).toStartWith('Today: Totals are retyped by hand a Inside the web request');
    expect(text).toContain('How it would go Works at any size, with three new things to run');
    expect(text).toContain('✓ No more: Retype each total');
  });

  test('offers to keep the choice in force, and proposes what is now advised', async () => {
    const markup = markupOf(renderOptionExplorer((await exampleCard('D-004')).decision));

    expect(markup).toMatch(/value="b"\s*checked/);
    expect(visibleText(markup)).toContain('To choose it, reply D-004 keep');
    expect(visibleText(markup)).toContain('To choose it, reply D-004 b');
    expect(visibleText(markup)).toContain('a Inside the web request Current choice');
  });
});

describe('trade-off profile', () => {
  test('places each option on each row, worse to the left and better to the right', async () => {
    const markup = markupOf(renderTradeoffProfile((await exampleCard('D-002')).decision));
    const [easy, perLine, doubleCount, effort, undo] = markerPositions(markup, 'a');
    const optionB = markerPositions(markup, 'b');

    expect(visibleText(markup)).toStartWith(
      'How the options trade off ← worse better → ' +
        'What a does: One row per invoice What b does: One row per line item Easy to import',
    );
    expect(visibleText(markup)).toContain('Takes little effort');
    expect(visibleText(markup)).toContain('Easy to undo later');
    expect(easy).toBeGreaterThan(optionB[0] ?? 0);
    expect(perLine).toBeLessThan(optionB[1] ?? 0);
    expect(doubleCount).toBeGreaterThan(optionB[2] ?? 0);
    expect(effort).toBeGreaterThan(optionB[3] ?? 0);
    expect(Math.abs((undo ?? 0) - (optionB[4] ?? 0))).toBeLessThan(40);
  });

  test('draws options tied on a row inside one capsule, so neither reads as ahead', async () => {
    const markup = markupOf(renderTradeoffProfile((await exampleCard('D-002')).decision));

    expect(markup.match(/class="profile__tie"/g)).toHaveLength(1);
  });

  test('keeps options that share a place side by side', async () => {
    const markup = markupOf(renderTradeoffProfile((await exampleCard('D-002')).decision));
    const undoA = markerPositions(markup, 'a').at(-1) ?? 0;
    const undoB = markerPositions(markup, 'b').at(-1) ?? 0;

    expect(undoB - undoA).toBeGreaterThan(20);
    expect(markup).not.toContain('<polyline');
  });

  test('says in words what each option does on each row', async () => {
    const text = visibleText(renderTradeoffProfile((await exampleCard('D-002')).decision));

    expect(text).toContain(
      'Supports per-line bookkeeping Those customers still retype Totals cannot',
    );
    expect(text).toContain('Small effort Medium effort');
    expect(text).toContain('Costly to undo: Customers save import mappings per column');
  });
});

describe('risk grid', () => {
  test('lists a couple of risks worst first, in words, without a grid', async () => {
    const risks = renderRiskGrid((await exampleCard('D-001')).decision);

    expect(visibleText(risks)).toBe(
      'What could go wrong ' +
        "1 A later renumbering breaks customers' reconciliation If you choose a Printed invoice number. " +
        'Likelihood low, impact high. ' +
        "Against it: Freeze the numbering scheme and say so in the export's documentation. " +
        '2 Competitors estimate our volume from sequential IDs If you choose b Internal database ID. ' +
        'Likelihood medium, impact medium. Nothing is planned against it.',
    );
    expect(markupOf(risks)).not.toContain('<svg');
  });

  test('puts a risk higher the worse it is and further right the likelier it is', () => {
    const decision = buildOpenDecision({
      options: [
        buildOption('a', 'costly', {
          risks: [
            { risk: 'Unlikely and mild', likelihood: 'low', impact: 'low' },
            { risk: 'Likely and severe', likelihood: 'high', impact: 'high' },
            { risk: 'Somewhere between', likelihood: 'medium', impact: 'medium' },
          ],
        }),
        buildOption('b', 'costly'),
      ],
    });
    const markup = markupOf(renderRiskGrid(decision));
    const centres = [...markup.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)"/g)].map((match) => [
      Number(match[1]),
      Number(match[2]),
    ]);
    const [severe = [0, 0], , mild = [0, 0]] = centres;

    expect(visibleText(markup)).toContain('1 Likely and severe');
    expect(visibleText(markup)).not.toContain('Likelihood high');
    expect(markup.match(/<g class="risks__marker" data-option="a">/g)).toHaveLength(3);
    expect(severe[0]).toBeGreaterThan(mild[0] ?? 0);
    expect(severe[1]).toBeLessThan(mild[1] ?? 0);
  });

  test('is left out when no option has a risk', () => {
    expect(renderRiskGrid(buildOpenDecision())).toBe(false);
  });
});

test('the foundation draws what a decision stands on, with what gave way marked broken', async () => {
  const card = await exampleCard('D-004');
  const foundation = renderFoundation('The choice in force', card.restsOn);

  expect(visibleText(foundation)).toBe(
    'The choice in force ' +
      'constraint Invoice data, including exported files, must be stored and processed in the EU region. ' +
      'assumption No customer has more than 5,000 invoices in a month. No longer true',
  );
  expect(markupOf(foundation).match(/foundation__pillar--broken/g)).toHaveLength(1);
  expect(renderFoundation('Anything', [])).toBe(false);
});

describe('decision map', () => {
  test('places every decision by what undoing it costs and who decides it', async () => {
    const markup = markupOf(renderDecisionMap(await exampleBoard()));
    const rows = markup
      .slice(0, markup.indexOf('<p class="legend">'))
      .split('<tr class="map__row')
      .slice(1);
    const cellsOf = (row: string): number[] =>
      row
        .split(/<td class="map__(?:cell|closed)"/)
        .slice(1)
        .map((cell) => (cell.match(/class="map__(ask|dot)/g) ?? []).length);

    expect(visibleText(markup)).toStartWith(
      'Every decision so far, by what undoing it would cost Trivial to undo minutes',
    );
    expect(visibleText(markup)).toContain('Waiting for you Ask 2 Ask 3 Ask 1 Decided by the agent');
    expect(visibleText(markup)).toEndWith(
      'a decision already taken; point at it for its name firm: only you can lift it',
    );
    expect(rows.map(cellsOf)).toEqual([
      [0, 0, 2, 1],
      [1, 0, 0],
      [0, 1, 0, 0],
    ]);
    expect(markup).toContain(
      '<a class="map__ask" href="#ask-1" title="Identifier in exported invoices">Ask 1</a>',
    );
    expect(markup).toContain(
      'title="Exports are scoped to one customer: One customer per export (firm)"',
    );
  });

  test('always shows that the agent decides nothing that is costly or impossible to undo', () => {
    const records = buildRecordSet({
      decisions: [buildTentativeDecision({ decidedBy: 'user' })],
    });
    const map = renderDecisionMap(buildBoard(records, buildProblem(), EXAMPLE_TODAY));

    expect(visibleText(map)).toContain(
      'Decided by the agent yours to overrule Never decided without you',
    );
    expect(renderDecisionMap(buildBoard(buildRecordSet(), buildProblem(), EXAMPLE_TODAY))).toBe(
      false,
    );
  });
});

test('the comparison table rates every option on the same rows', async () => {
  const matrix = renderComparisonMatrix((await exampleCard('D-002')).decision);
  const markup = markupOf(matrix);
  const rowOf = (label: string): string => {
    const start = markup.indexOf(`<th scope="row">${label}</th>`);
    return markup.slice(start, markup.indexOf('</tr>', start));
  };

  expect(rowOf('Easy to import')).toMatch(/data-option="a">\s*<span class="ball ball--strong"/);
  expect(rowOf('Easy to import')).toMatch(/data-option="b">\s*<span class="ball ball--fair"/);
  expect(rowOf('Easy to import')).toContain('<small>Larger files</small>');
  expect(visibleText(matrix)).toContain('a One row per invoice Recommended Totals only');
  expect(visibleText(matrix)).toContain(
    'Effort small medium To undo later Customers save import mappings per column',
  );
});

test('the comparison table draws what undoing costs only where the options differ in it', async () => {
  const sameCost = visibleText(renderComparisonMatrix((await exampleCard('D-002')).decision));
  const differingCost = visibleText(renderComparisonMatrix((await exampleCard('D-004')).decision));

  expect(sameCost).not.toContain('Costly to undo');
  expect(differingCost).toContain(
    'To undo later Cheap to undo Move generation behind a job without changing the file. Costly to undo',
  );
});

test('the hardening timeline shows the gate and what undoing costs after it', async () => {
  const text = visibleText(renderHardeningTimeline(await exampleCard('D-001')));

  expect(text).toBe(
    'When this gets harder to change Now: still easy to change When pull request 3 merges Cannot be undone ' +
      'What makes it harder to change: The first customer imports an export.',
  );
  expect(renderHardeningTimeline(await exampleCard('D-003'))).toBe(false);
});
