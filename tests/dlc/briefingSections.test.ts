import { expect, test } from 'bun:test';
import { renderAsksSection } from '../../src/dlc/board/asksSection.ts';
import { renderBackgroundSection } from '../../src/dlc/board/backgroundSection.ts';
import { type Board, buildBoard, selectBoardProblem } from '../../src/dlc/board/boardModel.ts';
import { renderProblemDepth, renderProblemSection } from '../../src/dlc/board/problemSection.ts';
import { measureReadingLoad } from '../../src/dlc/board/readingLoad.ts';
import { contextSchema, type RecordSet } from '../../src/dlc/records.ts';
import { markupOf, visibleText } from './briefingText.ts';
import { EXAMPLE_TODAY, loadExampleRecords } from './exampleRecords.ts';
import {
  buildOpenDecision,
  buildOption,
  buildProblem,
  buildRecordSet,
  buildSlice,
  buildTentativeDecision,
} from './recordBuilders.ts';

async function exampleBoard(): Promise<Board> {
  const records = await loadExampleRecords();
  return buildBoard(records, selectBoardProblem(records), EXAMPLE_TODAY);
}

const assumption = (id: string, statement: string, confidence: 'low' | 'medium') =>
  contextSchema.parse({
    id,
    kind: 'assumption',
    status: 'active',
    statement,
    source: 'A guess.',
    confidence,
    verifyBy: 'Watch three customers use it.',
    asOf: '2026-11-02',
    relatesTo: ['P-001'],
  });

test('the problem section shows today, how big it is, and the proposal, under the problem as title', async () => {
  const text = visibleText(renderProblemSection(await exampleBoard()));

  expect(text).toStartWith(
    'Briefing, as of 2026-12-07 Customers cannot get invoice data out of the app ' +
      '5 things need you ' +
      'Today Every month, finance staff retype invoice totals by hand',
  );
  expect(text).toContain('14 of 40 recent support tickets ask for an invoice export');
  expect(text).toContain("Proposed One click exports the month's invoices as a file");
  expect(text).toContain('Finance staff New Click Export for the month');
  expect(text).toContain('✓ No more: Retype each total');
  expect(text.indexOf('Today')).toBeLessThan(text.indexOf('Proposed'));
  expect(text).not.toContain('Who is affected');
});

test('the problem section says in a line how the proposal works, with the steps folded under it', async () => {
  const markup = markupOf(renderProblemSection(await exampleBoard()));
  const fold = markup.slice(markup.indexOf('<details class="fold">'));

  expect(visibleText(fold)).toStartWith(
    "How it works: The app reads one customer's invoices for the month and writes them as one CSV file " +
      "Invoice app Reads one customer's invoices for the month Export writer Turns each invoice into a CSV row",
  );
  expect(measureReadingLoad(fold.slice(0, fold.indexOf('</details>'))).openWords).toBe(19);
});

test('the problem section falls back to the statement and the outcome wanted when nothing is drawn', () => {
  const text = visibleText(
    renderProblemSection(buildBoard(buildRecordSet(), buildProblem(), EXAMPLE_TODAY)),
  );

  expect(text).toBe(
    'Briefing, as of 2026-12-07 Invoices cannot be exported ' +
      'Finance staff retype invoice totals because there is no export. ' +
      'Wanted: Invoices can be exported without retyping.',
  );
});

test('the problem section states the least proven assumption and folds how each will be checked', () => {
  const records = buildRecordSet({
    contexts: [
      assumption('C-001', 'Accounting tools can import CSV.', 'medium'),
      assumption('C-002', 'Customers will find the export button.', 'low'),
    ],
  });
  const section = renderProblemSection(buildBoard(records, buildProblem(), EXAMPLE_TODAY));
  const fold = markupOf(section).slice(markupOf(section).indexOf('<details'));

  expect(visibleText(fold)).toBe(
    'Not yet proven: Customers will find the export button. and 1 more ' +
      'Confidence: low. To check: Watch three customers use it. ' +
      'Accounting tools can import CSV. Confidence: medium. To check: Watch three customers use it.',
  );
  expect(fold).toStartWith('<details class="fold fold--caveat" id="unproven">');
  expect(fold.match(/Customers will find the export button/g)).toHaveLength(1);
});

test('the problem section leaves out assumptions that are no longer held', async () => {
  const text = visibleText(renderProblemSection(await exampleBoard()));

  expect(text).toContain(
    'Not yet proven: The accounting tools our customers use can import CSV files.',
  );
  expect(text).not.toContain('and 1 more');
  expect(text).not.toContain('No customer has more than 5,000 invoices');
});

test('the problem in depth gives the statement and its terms', async () => {
  const text = visibleText(renderProblemDepth(await exampleBoard()));

  expect(text).toStartWith('Finance staff at customer companies retype invoice totals');
  expect(text).toContain(
    'Who is affected Finance staff at customer companies Our support team, who answer export requests by hand',
  );
  expect(text).toContain('Solved when Export-related support tickets fall below 2 a month');
  expect(text).toContain('Not in scope A general reporting or analytics feature');
  expect(text).not.toContain('parts');
});

test('the problem in depth gives each part a line that opens to the part in full', () => {
  const root = buildProblem({ id: 'P-001' });
  const records = buildRecordSet({
    problems: [
      root,
      buildProblem({
        id: 'P-002',
        title: 'Totals are retyped by hand',
        statement: 'Staff retype every total.',
        successSignals: ['Nobody retypes a total'],
        nonGoals: [],
        partOf: 'P-001',
      }),
      buildProblem({
        id: 'P-003',
        title: 'Support exports by hand',
        statement: 'Support does it.',
        successSignals: ['Support runs no exports'],
        nonGoals: [],
        partOf: 'P-001',
      }),
    ],
    slices: [
      buildSlice({ id: 'S-001', problem: 'P-002', status: 'merged' }),
      buildSlice({ id: 'S-002', problem: 'P-002' }),
      buildSlice({ id: 'S-003', problem: 'P-003' }),
      buildSlice({ id: 'S-004', problem: 'P-001' }),
    ],
  });

  const depth = renderProblemDepth(buildBoard(records, root, EXAMPLE_TODAY));
  const parts = markupOf(depth).slice(markupOf(depth).indexOf('<div class="parts">'));

  expect(visibleText(parts)).toBe(
    'The problem has 2 parts ' +
      'Totals are retyped by hand 1 of 2 pull requests merged Staff retype every total. ' +
      'Who is affected Finance staff Solved when Nobody retypes a total ' +
      'Support exports by hand 1 pull request Support does it. ' +
      'Who is affected Finance staff Solved when Support runs no exports ' +
      '1 more pull request serves the problem as a whole.',
  );
  expect(measureReadingLoad(parts).openWords).toBe(33);
});

test('the asks section says how weighty the asks are and gives one row each', async () => {
  const section = renderAsksSection(await exampleBoard());
  const rows = markupOf(section)
    .split('<li class="ask"')
    .slice(1)
    .map((row) => visibleText(`<li${row.split('<div class="ask__detail">')[0]}`));

  expect(visibleText(section)).toStartWith(
    '5 things need you. 3 choices are hard to undo; take those slowly. ' +
      'Reply with the code shown, or in your own words. Rows open for the reasoning.',
  );
  expect(rows).toEqual([
    '1 Which identifier should each exported invoice carry? ' +
      'Recommended: Printed invoice number, over Internal database ID or New export-only ID. Cannot be undone D-001 a',
    '2 What is one row of the export? ' +
      'Recommended: One row per invoice, over One row per line item. Costly to undo D-002 a',
    '3 Re-confirm: Where is the export file produced? ' +
      'Now recommended: Background job, in place of Inside the web request. ' +
      'No longer true: No customer has more than 5,000 invoices in a month. Costly to undo D-004 b',
    "4 Do accountants outside the customer's company need to download exports themselves? " +
      'If they do, exports need a way to share a file with someone who has no account. ' +
      'Until you answer, the agent assumes: Only people with an account download exports. C-005: your answer',
    '5 Review the open pull request: Export endpoint behind a feature flag, about 380 lines',
  ]);
});

test('the reasoning behind each ask is folded into its row, one row open at a time', async () => {
  const markup = markupOf(renderAsksSection(await exampleBoard()));

  expect(markup.match(/<details name="ask">/g)).toHaveLength(4);
  expect(markup.match(/<article class="decision /g)).toHaveLength(3);
  expect(markup).not.toContain('<details name="ask" open');
  expect(measureReadingLoad(markup).openWords).toBeLessThan(180);
});

test('a pull request open for review is an ask that opens to where to look', async () => {
  const markup = markupOf(renderAsksSection(await exampleBoard()));
  const reviewAsk = visibleText(markup.slice(markup.indexOf('id="ask-5"')));

  expect(reviewAsk).toContain(
    '2. Export endpoint behind a feature flag about 380 lines, #44 The customer filter in src/invoices/exportQuery.ts',
  );
  expect(reviewAsk).not.toContain('Turn invoices into export rows');
});

test('a decision kept under review offers to keep it when nothing else is advised', () => {
  const records = buildRecordSet({
    decisions: [buildTentativeDecision({ reviewBy: '2026-11-30', recommended: 'a' })],
  });
  const text = visibleText(renderAsksSection(buildBoard(records, buildProblem(), EXAMPLE_TODAY)));

  expect(text).toContain(
    '1 Re-confirm: Which format should the export produce? Chosen earlier: Option a. ' +
      'It was due another look by 2026-11-30. Costly to undo D-001 keep',
  );
  expect(text).toEndWith('To answer, reply to the agent: D-001 keep (or b)');
});

test('the asks section is honest when work is ahead of the confirmation it asks for', () => {
  const problem = buildProblem({ status: 'draft' });
  const withWork = buildRecordSet({
    problems: [problem],
    slices: [buildSlice({ status: 'built' })],
  });
  const textFor = (records: typeof withWork) =>
    visibleText(renderAsksSection(buildBoard(records, problem, EXAMPLE_TODAY)));

  expect(textFor(withWork)).toContain(
    'One thing needs you. Reply with the code shown, or in your own words. ' +
      'Rows open for the reasoning. ' +
      '1 Is this the right problem to solve? ' +
      'Work ran ahead of this question: 1 of 1 pull requests are already written or under way. ' +
      'None has merged, so a correction costs rework, not a rollback. ' +
      'P-001 yes Finance staff retype invoice totals because there is no export.',
  );
  expect(textFor(buildRecordSet({ problems: [problem] }))).toContain(
    'Nothing is built until you confirm it.',
  );
  expect(
    visibleText(renderAsksSection(buildBoard(buildRecordSet(), buildProblem(), EXAMPLE_TODAY))),
  ).toBe('Nothing is waiting on you.');
});

test('one reply accepts what is proposed, leaving out choices that are hard to undo', () => {
  const problem = buildProblem({ status: 'draft' });
  const cheap = [buildOption('a'), buildOption('b')];
  const costly = [buildOption('a', 'costly'), buildOption('b')];
  const textFor = (decisions: RecordSet['decisions']) =>
    visibleText(
      renderAsksSection(
        buildBoard(buildRecordSet({ problems: [problem], decisions }), problem, EXAMPLE_TODAY),
      ),
    );

  expect(
    textFor([
      buildOpenDecision({ id: 'D-001', options: cheap, recommended: 'a' }),
      buildOpenDecision({ id: 'D-002', options: cheap, recommended: 'b' }),
    ]),
  ).toEndWith('Agree with all of it? Reply P-001 yes, D-001 a, D-002 b');
  expect(textFor([buildOpenDecision({ id: 'D-001', options: cheap, recommended: 'a' })])).toContain(
    'Compare the 2 options side by side',
  );
  expect(
    textFor([
      buildOpenDecision({ id: 'D-001', options: costly, recommended: 'a' }),
      buildOpenDecision({ id: 'D-002', options: cheap, recommended: 'b' }),
    ]),
  ).toEndWith('Agree with numbers 1 and 3? Reply P-001 yes, D-002 b');
  expect(
    textFor([buildOpenDecision({ id: 'D-001', options: costly, recommended: 'a' })]),
  ).not.toContain('Agree with');
});

test('the background folds the problem in depth, the decisions taken, and what the work rests on', async () => {
  const background = renderBackgroundSection(await exampleBoard());
  const text = visibleText(background);

  expect(measureReadingLoad(markupOf(background)).openWords).toBeLessThan(45);
  expect(text).toContain(
    'The 4 pull requests one by one, with a guide for reviewers Order Pull request and what it delivers',
  );
  expect(text).toContain('Background The problem in depth Finance staff at customer companies');
  expect(text).toContain(
    '2 decisions already taken, 1 by the agent for you to overrule ' +
      'CSV writer Small in-house writer Trivial to undo the agent ' +
      'Exports are scoped to one customer One customer per export Cheap to undo you, firm',
  );
  expect(text).toContain('Exports need to be parsed back in, or a second CSV producer appears');
  expect(text).not.toContain('Identifier in exported invoices');
  expect(text).toContain('What this rests on: 1 constraint, 2 assumptions, 2 facts');
  expect(text).toContain('No customer has more than 5,000 invoices in a month. No longer true');
  expect(text.indexOf('Invoice data, including exported files')).toBeLessThan(
    text.indexOf('Invoices live in one table'),
  );
});

test('the background leaves the problem in depth to the ask while the problem is unconfirmed', () => {
  const problem = buildProblem({ status: 'draft' });
  const records = buildRecordSet({
    problems: [problem],
    decisions: [
      buildTentativeDecision({
        id: 'D-001',
        decidedBy: 'agent',
        options: [buildOption('a'), buildOption('b')],
      }),
    ],
  });
  const text = visibleText(renderBackgroundSection(buildBoard(records, problem, EXAMPLE_TODAY)));

  expect(text).not.toContain('The problem in depth');
  expect(text).toContain('1 decision already taken, 1 by the agent for you to overrule');
});
