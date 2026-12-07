import { expect, test } from 'bun:test';
import { type Board, buildBoard, selectBoardProblem } from '../../src/dlc/board/boardModel.ts';
import { renderPlanGraph } from '../../src/dlc/board/graph/planGraph.ts';
import { EXAMPLE_TODAY, loadExampleRecords } from './exampleRecords.ts';
import { buildProblem, buildRecordSet, buildSlice } from './recordBuilders.ts';

async function exampleBoard(): Promise<Board> {
  const records = await loadExampleRecords();
  return buildBoard(records, selectBoardProblem(records), EXAMPLE_TODAY);
}

/** The opening tag of the group that draws the slice `sliceId`. */
function sliceGroup(markup: string, sliceId: string): string {
  const idAt = markup.indexOf(`>${sliceId}</text>`);
  const start = markup.lastIndexOf('<g class="plan-slice ', idAt);
  return markup.slice(start, markup.indexOf('>', start) + 1).replace(/\s+/g, ' ');
}

test('the plan graph draws slices with their status, size flag, and what they wait for', async () => {
  const markup = renderPlanGraph(await exampleBoard()).markup;

  expect(sliceGroup(markup, 'S-001')).toBe(
    '<g class="plan-slice plan-slice--merged load--within-budget ">',
  );
  expect(sliceGroup(markup, 'S-003')).toBe(
    '<g class="plan-slice plan-slice--planned load--within-budget is-waiting">',
  );
  expect(sliceGroup(markup, 'S-004')).toBe(
    '<g class="plan-slice plan-slice--planned load--yellow-flag is-waiting">',
  );
  // Three dependency arrows, and one waiting arrow from each open decision to each slice it blocks.
  expect(markup.match(/class="plan-link"/g)).toHaveLength(3);
  expect(markup.match(/class="plan-link plan-link--waits"/g)).toHaveLength(3);
  expect(markup.match(/class="plan-gate"/g)).toHaveLength(2);
  expect(markup).toContain('<a href="#D-001" class="plan-gate">');
  expect(markup.match(/class="plan-slice__lock"/g)).toHaveLength(1);
  expect(markup).toContain('Merging this makes D-001, D-002 harder to change');
});

test('the plan graph sizes each bar against the review budget', () => {
  const records = buildRecordSet({
    slices: [
      buildSlice({ id: 'S-001', estimatedLines: 300 }),
      buildSlice({ id: 'S-002', estimatedLines: 5000 }),
    ],
  });
  const markup = renderPlanGraph(buildBoard(records, buildProblem(), EXAMPLE_TODAY)).markup;
  const fillWidths = [...markup.matchAll(/class="plan-slice__fill"[^>]*?width="([\d.]+)"/g)].map(
    (match) => Number(match[1]),
  );

  // The bar is 148 wide and stands for 1200 lines.
  expect(fillWidths).toEqual([37, 148]);
});

test('a long plan runs downwards and a short one sideways', () => {
  const chainOf = (length: number) =>
    Array.from({ length }, (_, index) =>
      buildSlice({
        id: `S-00${index + 1}`,
        dependsOn: index === 0 ? [] : [`S-00${index}`],
      }),
    );
  const sizeOf = (length: number) => {
    const board = buildBoard(
      buildRecordSet({ slices: chainOf(length) }),
      buildProblem(),
      EXAMPLE_TODAY,
    );
    const [, width, height] =
      renderPlanGraph(board).markup.match(/width="(\d+)"\s+height="(\d+)"/) ?? [];
    return { width: Number(width), height: Number(height) };
  };

  expect(sizeOf(3).width).toBeGreaterThan(sizeOf(3).height);
  expect(sizeOf(7).height).toBeGreaterThan(sizeOf(7).width);
});
