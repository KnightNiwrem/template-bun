import { expect, test } from 'bun:test';
import { renderBoardHtml } from '../../src/dlc/board/boardHtml.ts';
import { buildBoard, selectBoardProblem } from '../../src/dlc/board/boardModel.ts';
import { EXAMPLE_TODAY, loadExampleRecords } from './exampleRecords.ts';
import { buildProblem, buildRecordSet } from './recordBuilders.ts';

async function renderExampleBoard(): Promise<string> {
  const records = await loadExampleRecords();
  return renderBoardHtml(buildBoard(records, selectBoardProblem(records), EXAMPLE_TODAY));
}

test('renders one self-contained document with no scripts or network requests', async () => {
  const page = await renderExampleBoard();

  expect(page).toStartWith('<!DOCTYPE html>');
  expect(page).toContain('<title>P-001 Customers cannot get invoice data out of the app</title>');
  expect(page).not.toContain('<script');
  expect(page).not.toMatch(/(src|href)="https?:/);
  // Only references to markers inside the page itself are allowed.
  expect(page).not.toMatch(/url\((?!#)/);
});

test('summarises what waits on the user and shows it costliest first', async () => {
  const page = await renderExampleBoard();

  expect(page).toContain('<li>2 decisions need your answer</li>');
  expect(page).toContain('<li>1 decision to re-confirm</li>');
  expect(page).toContain('<li>1 question for you</li>');
  expect(page).toContain('<li>4 slices in the plan</li>');
  expect(page).toContain('<li>1 slice over the review budget</li>');

  const positionOf = (cardId: string): number => page.indexOf(`id="${cardId}"`);
  expect(positionOf('D-001')).toBeGreaterThan(0);
  expect(positionOf('D-001')).toBeLessThan(positionOf('D-002'));
  expect(positionOf('D-002')).toBeLessThan(positionOf('D-004'));
  expect(page).toContain('Do accountants outside the customer&#39;s company need to download');
});

test('maps every live decision into its reversal-cost column', async () => {
  const page = await renderExampleBoard();
  const columnOf = (cost: string): string => {
    const start = page.indexOf(`map__column--${cost}"`);
    return page.slice(start, page.indexOf('</ul>', start));
  };

  expect(columnOf('irreversible')).toContain('href="#D-001"');
  expect(columnOf('costly')).toContain('href="#D-002"');
  expect(columnOf('cheap')).toContain('href="#D-004"');
  expect(columnOf('cheap')).toContain('D-005');
  expect(columnOf('trivial')).toContain('Decided by the agent');
  expect(columnOf('trivial')).not.toContain('href=');
});

test('asks the user to confirm a draft problem and escapes its text', () => {
  const problem = buildProblem({
    status: 'draft',
    statement: 'Exports <b>fail</b> & nobody knows.',
  });
  const page = renderBoardHtml(
    buildBoard(buildRecordSet({ problems: [problem] }), problem, EXAMPLE_TODAY),
  );

  expect(page).toContain('<li>1 problem statement to confirm</li>');
  expect(page).toContain('Is this the right problem?');
  expect(page).toContain('Exports &lt;b&gt;fail&lt;/b&gt; &amp; nobody knows.');
  expect(page).toContain('<kbd>P-001 yes</kbd>');
});

test('says so when nothing waits on the user', () => {
  const problem = buildProblem();
  const page = renderBoardHtml(buildBoard(buildRecordSet(), problem, EXAMPLE_TODAY));

  expect(page).toContain('Nothing is waiting on you.');
});

test('opens with the situation: the story of today and where it hurts', async () => {
  const page = await renderExampleBoard();
  const situation = page.slice(
    page.indexOf('<section class="situation">'),
    page.indexOf('id="needs-you"'),
  );

  expect(situation).toContain('Every month, finance staff retype invoice totals by hand');
  expect(situation).toContain('<li class="step step--person step--hurts">');
  expect(situation).toContain('By hand, every month, for every invoice');
  expect(situation).not.toContain('The problem and its parts');
});
