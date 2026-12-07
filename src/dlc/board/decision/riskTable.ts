import { proposedOption } from '../../decisionStanding.ts';
import type { Decision } from '../../records.ts';
import { html, type SafeHtml } from '../safeHtml.ts';
import { optionKey } from '../scales.ts';
import { preferenceTag } from './optionShowcase.ts';

/**
 * Lists every option's risks with how likely each is, how much it would hurt, and what would be
 * done about it. The preferred option's risks come first, since those are the ones being taken
 * on; a risk with no mitigation says so.
 */
export function renderRiskTable(decision: Decision): SafeHtml | false {
  const preferredKey = proposedOption(decision)?.key;
  const risks = decision.options
    .flatMap((option) => option.risks.map((risk) => ({ option, risk })))
    .sort(
      (left, right) =>
        Number(right.option.key === preferredKey) - Number(left.option.key === preferredKey),
    );
  if (risks.length === 0) return false;

  return html`
    <div class="scroll">
      <table class="risks">
        <thead>
          <tr>
            <th>Risk</th>
            <th>If you choose</th>
            <th>Likelihood</th>
            <th>Impact</th>
            <th>What would be done about it</th>
          </tr>
        </thead>
        <tbody>
          ${risks.map(
            ({ option, risk }) => html`
              <tr data-option="${option.key}">
                <th scope="row">${risk.risk}</th>
                <td>${optionKey(option.key)} ${option.name} ${preferenceTag(decision, option)}</td>
                <td>${risk.likelihood}</td>
                <td>${risk.impact}</td>
                <td>${risk.mitigation ?? html`<span class="quiet">Nothing planned</span>`}</td>
              </tr>`,
          )}
        </tbody>
      </table>
    </div>`;
}
