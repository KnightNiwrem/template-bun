import { expect, test } from 'bun:test';
import { renderAsksSection } from '../../src/dlc/board/asksSection.ts';
import { type Board, buildBoard, selectBoardProblem } from '../../src/dlc/board/boardModel.ts';
import { renderDecisionLogSection } from '../../src/dlc/board/decisionLogSection.ts';
import { renderProblemSection } from '../../src/dlc/board/problemSection.ts';
import { renderReferenceSection } from '../../src/dlc/board/referenceSection.ts';
import { renderSummary } from '../../src/dlc/board/summarySection.ts';
import { contextSchema } from '../../src/dlc/records.ts';
import { markupOf, visibleText } from './briefingText.ts';
import { EXAMPLE_TODAY, loadExampleRecords } from './exampleRecords.ts';
import {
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

test('the summary gives the proposal, the asks, and where things stand under the problem', async () => {
  const summary = renderSummary(await exampleBoard());

  expect(visibleText(summary)).toBe(
    'Briefing, as of 2026-12-07 Customers cannot get invoice data out of the app ' +
      "The proposal One click exports the month's invoices as a file the accounting tool imports " +
      'Needed from you Decide: Identifier in exported invoices Decide: CSV row layout ' +
      'Re-confirm: Where the export file is produced ' +
      "Do accountants outside the customer's company need to download exports themselves? " +
      'Understand Problem confirmed Decide 4 asks open, 2 decided ' +
      'Build 2 of 4 pull requests written Review 1 waiting for your review, 1 merged',
  );
  expect(markupOf(summary)).toContain('<a href="#ask-1">');
  expect(markupOf(summary)).toContain('<li class="stage stage--needs-you">');
});

test('the summary falls back to the outcome wanted, and says when nothing is needed', () => {
  const text = visibleText(
    renderSummary(buildBoard(buildRecordSet(), buildProblem(), EXAMPLE_TODAY)),
  );

  expect(text).toContain('The proposal Invoices can be exported without retyping.');
  expect(text).toContain('Needed from you Nothing right now.');
});

test('the summary puts the least proven assumption up front', () => {
  const records = buildRecordSet({
    contexts: [
      contextSchema.parse({
        id: 'C-001',
        kind: 'assumption',
        status: 'active',
        statement: 'Customers will find the export button.',
        source: 'A guess.',
        confidence: 'low',
        verifyBy: 'Watch three customers use it.',
        asOf: '2026-11-02',
        relatesTo: ['P-001'],
      }),
    ],
  });
  const summary = renderSummary(buildBoard(records, buildProblem(), EXAMPLE_TODAY));

  expect(visibleText(summary)).toContain(
    'Not yet proven: Customers will find the export button. How it will be checked',
  );
  expect(markupOf(summary)).toContain('<a href="#unproven">');
});

test('the problem section shows today, the proposal, how it works, and what would count as solved', async () => {
  const text = visibleText(renderProblemSection(await exampleBoard()));

  expect(text).toContain('Today Every month, finance staff retype invoice totals by hand');
  expect(text).toContain('14 of 40 recent support tickets ask for an invoice export');
  expect(text).toContain("Proposed One click exports the month's invoices as a file");
  expect(text).toContain('Finance staff New Click Export for the month');
  expect(text).toContain('✓ No more: Retype each total');
  expect(text).toContain(
    "How it works The app reads one customer's invoices for the month and streams them as CSV",
  );
  expect(text).toContain(
    'Who is affected Finance staff at customer companies Our support team, who answer export requests by hand',
  );
  expect(text).toContain('Solved when Export-related support tickets fall below 2 a month');
  expect(text).toContain('Not in scope A general reporting or analytics feature');
  expect(text.indexOf('Today')).toBeLessThan(text.indexOf('Proposed'));
  expect(text.indexOf('Proposed')).toBeLessThan(text.indexOf('How it works'));
});

test('the problem section states what is not yet proven, least certain first', async () => {
  const text = visibleText(renderProblemSection(await exampleBoard()));

  expect(text).toContain(
    'Not yet proven The proposal rests on these assumptions. Correct any that are wrong. ' +
      'The accounting tools our customers use can import CSV files. Confidence medium To check: Ask',
  );
  expect(text).not.toContain('No customer has more than 5,000 invoices');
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
      buildProblem({
        id: 'P-003',
        title: 'Support exports by hand',
        statement: 'Support does it.',
        partOf: 'P-001',
      }),
    ],
    slices: [
      buildSlice({ id: 'S-001', problem: 'P-002', status: 'merged' }),
      buildSlice({ id: 'S-002', problem: 'P-002' }),
      buildSlice({ id: 'S-003', problem: 'P-003' }),
    ],
  });

  const text = visibleText(renderProblemSection(buildBoard(records, root, EXAMPLE_TODAY)));

  expect(text).toContain(
    'The problem has 2 parts ' +
      'Totals are retyped by hand Staff retype every total. 1 of 2 pull requests merged ' +
      'Support exports by hand Support does it. 1 pull request',
  );
});

test('the asks section says how weighty the asks are and lists them with what they block', async () => {
  const section = renderAsksSection(await exampleBoard());
  const text = visibleText(section);

  expect(text).toStartWith(
    'Needed from you 4 things need you. 2 choices are hard to undo; take those slowly. ' +
      '1 Decide: Identifier in exported invoices Recommended: Printed invoice number. ' +
      'Until you answer, this cannot start: Enable export for customers; Per-line-item export file. ' +
      'Cannot be undone Compare options D-001 a',
  );
  expect(text).toContain(
    '3 Re-confirm: Where the export file is produced Chosen earlier: Inside the web request. ' +
      'What it rested on has changed; keep it or change it. ' +
      'Until you answer, this cannot start: Export endpoint behind a feature flag. ' +
      'Cheap to undo Compare options D-004 keep',
  );
  expect(text).toContain(
    "4 Do accountants outside the customer's company need to download exports themselves? " +
      'If they do, exports need a way to share a file with someone who has no account. C-005: your answer',
  );
  expect(markupOf(section).match(/<article class="decision /g)).toHaveLength(3);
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
    'One thing needs you. 1 Confirm the problem is understood ' +
      'Work has run ahead of this confirmation: 1 of 1 pull requests, about 200 lines, ' +
      'are under way or written on this reading of the problem. ' +
      'None has merged, so a correction costs rework on those and no rollback. ' +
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
  const beforeFold = markupOf(log).slice(0, markupOf(log).indexOf('<details class="fold">'));

  expect(visibleText(beforeFold)).toBe(
    'Decided so far 2 decisions are in force. ' +
      'The agent took 1 that is easy to undo; overrule it if you disagree. ' +
      '1 is firm and only you can lift it. ' +
      'CSV writer Small in-house writer Trivial to undo the agent ' +
      'Exports are scoped to one customer One customer per export Cheap to undo you, firm',
  );
  expect(visibleText(log)).toContain(
    'Exports need to be parsed back in, or a second CSV producer appears',
  );
  expect(visibleText(log)).not.toContain('Identifier in exported invoices');
});

test('a long list of decisions taken is folded away whole', () => {
  const options = [buildOption('a'), buildOption('b')];
  const records = buildRecordSet({
    decisions: Array.from({ length: 5 }, (_, index) =>
      buildTentativeDecision({ id: `D-00${index + 1}`, decidedBy: 'agent', options }),
    ),
  });
  const log = renderDecisionLogSection(buildBoard(records, buildProblem(), EXAMPLE_TODAY));
  const beforeFold = markupOf(log).slice(0, markupOf(log).indexOf('<details class="fold">'));

  expect(visibleText(beforeFold)).toBe(
    'Decided so far 5 decisions are in force. The agent took 5 that are easy to undo; overrule any of them.',
  );
  expect(visibleText(log)).toContain('The 5 decisions, one line each');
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
