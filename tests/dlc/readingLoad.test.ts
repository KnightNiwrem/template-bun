import { expect, test } from 'bun:test';
import {
  classifyReadingLoad,
  formatReadingMeasurement,
  measureReadingLoad,
} from '../../src/dlc/board/readingLoad.ts';

const page = (body: string): string =>
  `<!DOCTYPE html><html><head><title>Ignored title words</title><style>.a { color: red; }</style></head><body>${body}</body></html>`;

test('counts the words a reader sees, ignoring markup, the head, and styles', () => {
  const measurement = measureReadingLoad(
    page('<h1>Totals are retyped</h1><p>By hand, every <b>month</b>.</p>'),
  );

  expect(measurement).toEqual({
    openWords: 7,
    pictureWords: 0,
    foldedWords: 0,
    readingLoad: 'within-budget',
  });
});

test('counts a closed fold as folded, apart from its summary', () => {
  const measurement = measureReadingLoad(
    page(
      '<p>One two.</p><details class="fold"><summary>Three four five</summary><p>Six seven eight nine.</p></details>',
    ),
  );

  expect(measurement.openWords).toBe(5);
  expect(measurement.foldedWords).toBe(4);
});

test('counts an open fold as part of the page', () => {
  const measurement = measureReadingLoad(
    page('<details class="fold" open><summary>One two</summary><p>Three four.</p></details>'),
  );

  expect(measurement.openWords).toBe(4);
  expect(measurement.foldedWords).toBe(0);
});

test('raises a yellow flag above 450 words and a red flag above 700', () => {
  expect(classifyReadingLoad(450)).toBe('within-budget');
  expect(classifyReadingLoad(451)).toBe('yellow-flag');
  expect(classifyReadingLoad(700)).toBe('yellow-flag');
  expect(classifyReadingLoad(701)).toBe('red-flag');
});

test('reports the load with how long it takes to read', () => {
  const words = Array.from({ length: 800 }, () => 'word').join(' ');

  expect(formatReadingMeasurement(measureReadingLoad(page(`<p>${words}</p>`)))).toBe(
    [
      'Reading budget: 800 words of text on the open page, about 4 minutes to read: RED FLAG: a wall of text; cut it down before showing it',
      '  (yellow flag above 450, red flag above 700; 0 more words label its pictures, and 0 are folded away)',
    ].join('\n'),
  );
});

test('a fold inside a fold stays folded, and a fold inside an open fold folds only itself', () => {
  const nested = measureReadingLoad(
    page(
      '<details><summary>One</summary><p>Two three.</p>' +
        '<details open><summary>Four</summary><p>Five.</p></details></details>',
    ),
  );
  const openThenClosed = measureReadingLoad(
    page(
      '<details open><summary>One</summary><details><summary>Two</summary><p>Three four.</p></details></details>',
    ),
  );

  expect([nested.openWords, nested.foldedWords]).toEqual([1, 4]);
  expect([openThenClosed.openWords, openThenClosed.foldedWords]).toEqual([2, 2]);
});

test('leaves out text that is not read as prose', () => {
  const measurement = measureReadingLoad(
    page(
      '<p>One two.</p><ol aria-hidden="true"><li>480</li><li>320</li></ol><svg><title>Tooltip words</title><rect x="1" /></svg>',
    ),
  );

  expect(measurement.openWords).toBe(2);
  expect(measurement.foldedWords).toBe(0);
});

test('counts the labels of a picture on the page apart from running text', () => {
  const measurement = measureReadingLoad(
    page(
      '<p>One two.</p><figure><figcaption>Three four</figcaption><svg><text>Five</text></svg></figure>' +
        '<details><summary>Six</summary><figure><svg><text>Seven eight</text></svg></figure></details>',
    ),
  );

  expect([measurement.openWords, measurement.pictureWords, measurement.foldedWords]).toEqual([
    3, 3, 2,
  ]);
});
