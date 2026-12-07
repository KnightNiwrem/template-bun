import type { Decision } from '../../records.ts';
import { html, type SafeHtml } from '../safeHtml.ts';
import { levelScale, optionKey } from '../scales.ts';

const LEVELS = ['low', 'medium', 'high'] as const;

/**
 * Lists every option's risks, worst first, with how likely each is, how much it would hurt, and
 * what would be done about it. A risk with no mitigation says so, since that is worth knowing.
 */
export function renderRiskTable(decision: Decision): SafeHtml | false {
  const risks = decision.options
    .flatMap((option) => option.risks.map((risk) => ({ option, risk })))
    .sort((left, right) => severityOf(right.risk) - severityOf(left.risk));
  if (risks.length === 0) return false;

  return html`
    <div class="scroll">
      <table class="risks">
        <thead>
          <tr>
            <th>Risk</th>
            <th>Likelihood</th>
            <th>Impact</th>
            <th>What would be done about it</th>
          </tr>
        </thead>
        <tbody>
          ${risks.map(
            ({ option, risk }) => html`
              <tr data-option="${option.key}">
                <th scope="row">${optionKey(option.key)} ${risk.risk}</th>
                <td>${levelScale('', risk.likelihood)}</td>
                <td>${levelScale('', risk.impact)}</td>
                <td>${risk.mitigation ?? html`<span class="quiet">Nothing planned</span>`}</td>
              </tr>`,
          )}
        </tbody>
      </table>
    </div>`;
}

function severityOf(risk: {
  likelihood: (typeof LEVELS)[number];
  impact: (typeof LEVELS)[number];
}): number {
  return LEVELS.indexOf(risk.likelihood) + LEVELS.indexOf(risk.impact);
}
