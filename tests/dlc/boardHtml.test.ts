import { expect, test } from 'bun:test';
import { renderBoardHtml } from '../../src/dlc/board/boardHtml.ts';
import { buildBoard, selectBoardProblem } from '../../src/dlc/board/boardModel.ts';
import { measureReadingLoad } from '../../src/dlc/board/readingLoad.ts';
import { EXAMPLE_TODAY, loadExampleRecords } from './exampleRecords.ts';
import { buildProblem, buildRecordSet } from './recordBuilders.ts';

async function renderExampleBoard(): Promise<string> {
  const records = await loadExampleRecords();
  return renderBoardHtml(buildBoard(records, selectBoardProblem(records), EXAMPLE_TODAY));
}

test('renders one self-contained document with no scripts or network requests', async () => {
  const page = await renderExampleBoard();

  expect(page).toStartWith('<!DOCTYPE html>');
  expect(page).toContain('<title>Customers cannot get invoice data out of the app</title>');
  expect(page).not.toContain('<script');
  expect(page).not.toMatch(/(src|href)="https?:/);
  expect(page).not.toMatch(/url\((?!#)/);
});

test('is ordered as a briefing: the problem and proposal, the asks, the plan, then background', async () => {
  const page = await renderExampleBoard();
  const order = ['id="problem"', 'id="asks"', 'id="plan"', 'id="background"'].map((fragment) =>
    page.indexOf(fragment),
  );

  expect(order.every((position) => position > 0)).toBe(true);
  expect(order).toEqual([...order].sort((left, right) => left - right));
});

test('says the problem statement once, in the background', async () => {
  const page = await renderExampleBoard();
  const beforeBackground = page.slice(0, page.indexOf('id="background"'));

  expect(beforeBackground).not.toContain(
    'Finance staff at customer companies retype invoice totals',
  );
  expect(page.match(/Finance staff at customer companies retype invoice totals/g)).toHaveLength(1);
});

test('the open page of the worked example is within the reading budget', async () => {
  const reading = measureReadingLoad(await renderExampleBoard());

  expect(reading.readingLoad).toBe('within-budget');
  expect(reading.foldedWords).toBeGreaterThan(reading.openWords);
});

test('escapes record text', () => {
  const problem = buildProblem({
    status: 'draft',
    statement: 'Exports <b>fail</b> & nobody knows.',
  });
  const page = renderBoardHtml(
    buildBoard(buildRecordSet({ problems: [problem] }), problem, EXAMPLE_TODAY),
  );

  expect(page).toContain('Exports &lt;b&gt;fail&lt;/b&gt; &amp; nobody knows.');
  expect(page).toContain('<kbd>P-001 yes</kbd>');
});
