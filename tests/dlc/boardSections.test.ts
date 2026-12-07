import { expect, test } from 'bun:test';
import { type Board, buildBoard, selectBoardProblem } from '../../src/dlc/board/boardModel.ts';
import { renderDecisionLogSection } from '../../src/dlc/board/decisionLogSection.ts';
import type { SafeHtml } from '../../src/dlc/board/safeHtml.ts';
import { renderUnderstandingSection } from '../../src/dlc/board/understandingSection.ts';
import { storySchema } from '../../src/dlc/records.ts';
import { EXAMPLE_TODAY, loadExampleRecords } from './exampleRecords.ts';
import { buildProblem, buildRecordSet } from './recordBuilders.ts';

async function exampleBoard(): Promise<Board> {
  const records = await loadExampleRecords();
  return buildBoard(records, selectBoardProblem(records), EXAMPLE_TODAY);
}

function markupOf(section: SafeHtml | false): string {
  return section === false ? '' : section.markup;
}

/** Collapses the template's layout whitespace so assertions can quote visible text. */
function visibleText(section: SafeHtml | false): string {
  return markupOf(section)
    .replace(/<title>[^<]*<\/title>/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** The table row whose heading cell starts with `recordId`. */
function rowOf(section: SafeHtml | false, recordId: string): string {
  const markup = markupOf(section);
  const idAt = markup.indexOf(`<span class="id">${recordId}</span>`, markup.indexOf('<tbody>'));
  const start = markup.lastIndexOf('<tr', idAt);
  return markup
    .slice(start, markup.indexOf('</tr>', start))
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

test('the understanding lists problems and context as tables', async () => {
  const understanding = renderUnderstandingSection(await exampleBoard());
  const text = visibleText(understanding);

  expect(rowOf(understanding, 'P-001')).toContain(
    'accepted Finance staff at customer companies retype invoice totals',
  );
  expect(rowOf(understanding, 'P-001')).toContain(
    'Export-related support tickets fall below 2 a month',
  );
  expect(rowOf(understanding, 'C-003')).toBe(
    'assumption C-003 The accounting tools our customers use can import CSV files. ' +
      'Verify by: Ask the five customers who filed the most export tickets which tool they import into. ' +
      'medium The three export requests that name a tool all name one with CSV import. as of 2026-11-03',
  );
  expect(rowOf(understanding, 'C-006')).toContain('No longer true');
  expect(text.indexOf('C-004')).toBeLessThan(text.indexOf('C-003'));
  expect(text.indexOf('C-003')).toBeLessThan(text.indexOf('C-001'));
  expect(text).not.toContain('C-005');
});

test('the decision log tells tentative from firm and says what reopens a decision', async () => {
  const log = renderDecisionLogSection(await exampleBoard());

  expect(markupOf(log)).toContain('<tr class="log__row log__row--decided-by-agent">');
  expect(markupOf(log)).toContain('<tr class="log__row log__row--firm">');
  expect(rowOf(log, 'D-003')).toBe(
    'D-003 CSV writer Small in-house writer ' +
      'The export writes a fixed set of columns; property tests cover quoting and escaping. ' +
      'Trivial to undo Tentative, by the agent 2026-11-05 ' +
      'Exports need to be parsed back in, or a second CSV producer appears',
  );
  expect(rowOf(log, 'D-005')).toContain(
    'Firm, by you 2026-11-03 Tenant isolation is a contractual promise',
  );
  expect(visibleText(log)).not.toContain('D-001');
  expect(visibleText(log)).not.toContain('D-004');
});

test('the understanding draws the picture of each part of the problem that has one', () => {
  const picture = storySchema.parse({
    says: 'Totals are retyped by hand',
    steps: [
      { id: 'open', who: 'Finance staff', kind: 'person', does: 'Open the invoices' },
      {
        id: 'retype',
        who: 'Finance staff',
        kind: 'person',
        does: 'Retype each total',
        hurts: 'By hand',
      },
    ],
  });
  const root = buildProblem({ id: 'P-001', picture });
  const records = buildRecordSet({
    problems: [root, buildProblem({ id: 'P-002', partOf: 'P-001', picture })],
  });

  const understanding = renderUnderstandingSection(buildBoard(records, root, EXAMPLE_TODAY));

  expect(markupOf(understanding).match(/<figure class="story">/g)).toHaveLength(1);
  expect(visibleText(understanding)).toContain('P-002 Today Totals are retyped by hand');
});
