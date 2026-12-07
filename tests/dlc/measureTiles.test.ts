import { expect, test } from 'bun:test';
import { renderMeasureTiles } from '../../src/dlc/board/measureTiles.ts';
import { checkVisuals } from '../../src/dlc/visualRules.ts';
import { buildProblem, buildRecordSet } from './recordBuilders.ts';

const markupOf = (measures: Parameters<typeof renderMeasureTiles>[0]): string => {
  const tiles = renderMeasureTiles(measures);
  return tiles === false ? '' : tiles.markup;
};
const visibleText = (markup: string): string =>
  markup
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

test('a part of a countable whole is drawn as one mark per unit', () => {
  const markup = markupOf([{ value: 14, outOf: 40, label: 'tickets ask for an export' }]);

  expect(visibleText(markup)).toBe('14 of 40 tickets ask for an export');
  expect(markup.match(/<i class="[^"]*"><\/i>/g)).toHaveLength(40);
  expect(markup.match(/<i class="is-counted"><\/i>/g)).toHaveLength(14);
});

test('a part of a large or fractional whole is drawn as a share of a bar', () => {
  const markup = markupOf([{ value: 1200, outOf: 4800, label: 'requests fail' }]);

  expect(visibleText(markup)).toBe('1,200 of 4,800 requests fail');
  expect(markup).toContain('<b style="width: 25%"></b>');
  expect(markup).not.toContain('class="units"');
});

test('a plain count is a number and its label, and no measures draw nothing', () => {
  const markup = markupOf([{ value: 2, label: 'customers left' }]);

  expect(visibleText(markup)).toBe('2 customers left');
  expect(markup).not.toContain('class="units"');
  expect(renderMeasureTiles([])).toBe(false);
});

test('a measured part cannot exceed its whole', () => {
  const problem = buildProblem({ measures: [{ value: 41, outOf: 40, label: 'tickets' }] });

  expect(
    checkVisuals(buildRecordSet({ problems: [problem] })).map((finding) => finding.message),
  ).toEqual(['measures 41 out of 40; a part cannot exceed its whole']);
});
