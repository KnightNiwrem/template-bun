import type { Context } from '../records.ts';
import type { Board } from './boardModel.ts';
import { renderDecisionLog } from './decisionLog.ts';
import { renderProblemDepth } from './problemSection.ts';
import { renderPullRequestList } from './pullRequestList.ts';
import { renderReviewGuide } from './reviewGuide.ts';
import { html, type SafeHtml } from './safeHtml.ts';
import { recordId } from './scales.ts';

const KIND_ORDER: readonly Context['kind'][] = ['constraint', 'assumption', 'fact', 'question'];

/**
 * Material a reader may want but does not need in order to answer, each piece folded under a line
 * that says what is inside: the problem in depth, the decisions already taken, the pull requests
 * one by one with a guide for reviewers, and the constraints, assumptions, and facts the work
 * rests on with their sources.
 *
 * While the problem is waiting to be confirmed, its depth opens from that ask instead, so it is
 * left out here.
 */
export function renderBackgroundSection(board: Board): SafeHtml {
  const isConfirmed = [board.problem, ...board.subProblems].every(
    (problem) => problem.status !== 'draft',
  );
  const understanding = [...board.understanding].sort(
    (left, right) => KIND_ORDER.indexOf(left.kind) - KIND_ORDER.indexOf(right.kind),
  );

  return html`
    <section class="section" id="background">
      <h2>Background</h2>
      ${
        isConfirmed &&
        html`
          <details class="fold">
            <summary>The problem in depth</summary>
            ${renderProblemDepth(board)}
          </details>`
      }
      ${renderDecisionLog(board)}
      ${
        board.plan.length > 0 &&
        html`
          <details class="fold">
            <summary>
              The ${board.plan.length === 1 ? 'pull request' : `${board.plan.length} pull requests`}
              one by one, with a guide for reviewers
            </summary>
            ${renderPullRequestList(board)}
            <details class="fold">
              <summary>For reviewers: where to look in each, and the proof it works</summary>
              ${renderReviewGuide(board, board.plan)}
            </details>
          </details>`
      }
      ${
        understanding.length > 0 &&
        html`
          <details class="fold">
            <summary>What this rests on: ${describeKinds(understanding)}</summary>
            <div class="scroll">
              <table class="grid-table">
                <thead>
                  <tr>
                    <th>Kind</th>
                    <th>What</th>
                    <th>Confidence</th>
                    <th>Where it comes from</th>
                  </tr>
                </thead>
                <tbody>
                  ${understanding.map(renderContextRow)}
                </tbody>
              </table>
            </div>
          </details>`
      }
    </section>`;
}

function describeKinds(understanding: readonly Context[]): string {
  return (['constraint', 'assumption', 'fact'] as const)
    .map((kind) => {
      const count = understanding.filter((context) => context.kind === kind).length;
      return count === 0 ? '' : `${count} ${kind}${count === 1 ? '' : 's'}`;
    })
    .filter((part) => part !== '')
    .join(', ');
}

function renderContextRow(context: Context): SafeHtml {
  const isInvalidated = context.status === 'invalidated';
  return html`
    <tr class="context-row context-row--${context.status}">
      <td><span class="kind kind--${context.kind}">${context.kind}</span></td>
      <td>
        ${isInvalidated ? html`<s>${context.statement}</s>` : context.statement}
        ${isInvalidated && html`<span class="tag tag--alert">No longer true</span>`}
        ${context.kind === 'assumption' && html`<small>To check: ${context.verifyBy}</small>`}
        <small>${recordId(context.id)}</small>
      </td>
      <td>${context.kind === 'assumption' && context.confidence}</td>
      <td>
        ${context.kind === 'question' ? context.askedOf : context.source}
        <small>as of ${context.asOf}</small>
      </td>
    </tr>`;
}
