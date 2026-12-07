import { expect, test } from 'bun:test';
import { renderAsksSection } from '../../src/dlc/board/asksSection.ts';
import { type Board, buildBoard, selectBoardProblem } from '../../src/dlc/board/boardModel.ts';
import { renderDecisionLogSection } from '../../src/dlc/board/decisionLogSection.ts';
import { renderProblemSection } from '../../src/dlc/board/problemSection.ts';
import { renderReferenceSection } from '../../src/dlc/board/referenceSection.ts';
import { renderSummary } from '../../src/dlc/board/summarySection.ts';
import { markupOf, visibleText } from './briefingText.ts';
import { EXAMPLE_TODAY, loadExampleRecords } from './exampleRecords.ts';
import { buildProblem, buildRecordSet, buildSlice } from './recordBuilders.ts';

async function exampleBoard(): Promise<Board> {
  const records = await loadExampleRecords();
  return buildBoard(records, selectBoardProblem(records), EXAMPLE_TODAY);
}

test('the summary gives the problem, the proposal, the asks, and where things stand', async () => {
  const summary = renderSummary(await exampleBoard());

  expect(visibleText(summary)).toBe(
    'Briefing, as of 2026-12-07 Customers cannot get invoice data out of the app ' +
      'The problem Every month, finance staff retype invoice totals by hand ' +
      "The proposal One click exports the month's invoices as a file the accounting tool imports " +
      'Needed from you Decide: Identifier in exported invoices Decide: CSV row layout ' +
      'Re-confirm: Where the export file is produced ' +
      "Do accountants outside the customer's company need to download exports themselves? " +
      'Understand Problem confirmed Decide 4 answers needed, 2 decided ' +
      'Build 2 of 4 pull requests opened, 0 in progress Review 1 ready for your review, 1 merged',
  );
  expect(markupOf(summary)).toContain('<a href="#ask-1">');
  expect(markupOf(summary)).toContain('<li class="stage stage--needs-you">');
});

test('the summary falls back to the statement and outcome, and says when nothing is needed', () => {
  const problem = buildProblem();
  const text = visibleText(renderSummary(buildBoard(buildRecordSet(), problem, EXAMPLE_TODAY)));

  expect(text).toContain(
    'The problem Finance staff retype invoice totals because there is no export.',
  );
  expect(text).toContain('The proposal Invoices can be exported without retyping.');
  expect(text).toContain('Needed from you Nothing right now.');
});

test('the problem section shows today, how big it is, the proposal, and what is unproven', async () => {
  const section = renderProblemSection(await exampleBoard());
  const text = visibleText(section);

  expect(text).toContain('Today Every month, finance staff retype invoice totals by hand');
  expect(text).toContain('14 of 40 recent support tickets ask for an invoice export');
  expect(text).toContain("Proposed One click exports the month's invoices as a file");
  expect(text).toContain('Finance staff New Click Export for the month');
  expect(text).toContain('✓ No more: Retype each total');
  expect(text).toContain(
    'Not yet proven The proposal rests on these assumptions. Correct any that are wrong. ' +
      'The accounting tools our customers use can import CSV files. Confidence medium To check: Ask',
  );
  expect(text).not.toContain('No customer has more than 5,000 invoices');
  expect(text.indexOf('Today')).toBeLessThan(text.indexOf('Proposed'));
});

test('the problem section shows each part with its statement and how far it has got', () => {
  const root = buildProblem({ id: 'P-001' });
  const records = buildRecordSet({
    problems: [
      root,
      buildProblem({
        id: 'P-002',
        title: 'Totals are retyped by hand',
        statement: 'Staff retype every total.',
        partOf: 'P-001',
      }),
    ],
    slices: [
      buildSlice({ id: 'S-001', problem: 'P-002', status: 'merged' }),
      buildSlice({ id: 'S-002', problem: 'P-002' }),
    ],
  });

  const section = renderProblemSection(buildBoard(records, root, EXAMPLE_TODAY));

  expect(visibleText(section)).toContain(
    'The problem has 1 parts Totals are retyped by hand Staff retype every total. P-002 1 of 2 pull requests merged',
  );
  expect(markupOf(section).match(/progress__slice--\w[\w-]*/g)).toEqual([
    'progress__slice--merged',
    'progress__slice--planned',
  ]);
});

test('the asks section says how weighty the asks are and lists them with what waits', async () => {
  const section = renderAsksSection(await exampleBoard());
  const text = visibleText(section);

  expect(text).toStartWith(
    'Needed from you 4 things need you. 2 choices are hard to undo; take those slowly. ' +
      '1 Which identifier should each exported invoice carry? ' +
      'Recommended: Printed invoice number. Holds up: Enable export for customers. ' +
      'Cannot be undone Compare options D-001 a',
  );
  expect(text).toContain(
    '3 Where is the export file produced? Chosen earlier: Inside the web request. ' +
      'The ground under it has moved; keep it or change it. ' +
      'Holds up: Export endpoint behind a feature flag. Cheap to undo Compare options D-004 keep',
  );
  expect(text).toContain("4 Do accountants outside the customer's company need to download");
  expect(markupOf(section).match(/<article class="decision /g)).toHaveLength(3);
});

test('the asks section is honest when work is ahead of the confirmation it asks for', () => {
  const problem = buildProblem({ status: 'draft' });
  const withWork = buildRecordSet({
    problems: [problem],
    slices: [buildSlice({ status: 'in-progress' })],
  });
  const textFor = (records: typeof withWork) =>
    visibleText(renderAsksSection(buildBoard(records, problem, EXAMPLE_TODAY)));

  expect(textFor(withWork)).toContain(
    'One thing needs you. 1 Is the problem understood correctly? ' +
      'Work has started on this reading of the problem. Nothing has merged, so a correction only costs rework. ' +
      'See the problem P-001 yes',
  );
  expect(textFor(buildRecordSet({ problems: [problem] }))).toContain(
    'Nothing is built until this is confirmed.',
  );
  expect(
    visibleText(renderAsksSection(buildBoard(buildRecordSet(), buildProblem(), EXAMPLE_TODAY))),
  ).toBe('Needed from you Nothing is waiting on you.');
});

test('decisions taken are one line each, with the reasons folded away', async () => {
  const log = renderDecisionLogSection(await exampleBoard());
  const text = visibleText(log);

  expect(text).toStartWith(
    'Decided so far 2 decisions are in force. ' +
      'The agent took 1 that is cheap to undo; overrule it if you disagree. ' +
      '1 is firm and only you can lift it. ' +
      'CSV writer Small in-house writer Trivial to undo the agent ' +
      'Exports are scoped to one customer One customer per export Cheap to undo you, firm',
  );
  expect(markupOf(log)).toContain('<details class="fold">');
  expect(text).toContain('Exports need to be parsed back in, or a second CSV producer appears');
  expect(text).not.toContain('Identifier in exported invoices');
});

test('reference material is folded away: problems in full and what the work rests on', async () => {
  const reference = renderReferenceSection(await exampleBoard());
  const text = visibleText(reference);

  expect(markupOf(reference).match(/<details class="fold">/g)).toHaveLength(2);
  expect(text).toContain('The problem in full');
  expect(text).toContain('What this rests on: 1 constraint, 2 assumptions, 2 facts');
  expect(text).toContain('Export-related support tickets fall below 2 a month');
  expect(text).toContain('No customer has more than 5,000 invoices in a month. No longer true');
  expect(text.indexOf('Invoice data, including exported files')).toBeLessThan(
    text.indexOf('Invoices live in one table'),
  );
});
