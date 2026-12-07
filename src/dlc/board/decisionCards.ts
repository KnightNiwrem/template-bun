import type { Context, Decision, DecisionOption } from '../records.ts';
import type { DecisionCard } from './boardModel.ts';
import { html, type SafeHtml } from './safeHtml.ts';
import { effortScale, levelScale, recordId, reversalMeter } from './scales.ts';

/** Renders a decision the user is asked to answer or re-confirm, with its options side by side. */
export function renderDecisionCard(card: DecisionCard): SafeHtml {
  const { decision } = card;
  const isReconfirmation = card.lane === 'awaiting-reconfirmation';

  return html`
    <article class="decision decision--${card.lane}" id="${decision.id}">
      <header class="decision__head">
        <h3>${recordId(decision.id)} ${decision.title}</h3>
        ${reversalMeter(card.reversalCost)}
      </header>
      <p class="decision__question">${decision.question}</p>
      ${isReconfirmation && renderReconfirmationReasons(card)}
      <dl class="stakes">
        ${stake('Holds up', card.waitingSliceIds.join(', '))}
        ${stake('Gets harder to change when', hardeningText(decision))}
        ${stake('Covers', decision.appliesTo)}
        ${stake('Asked although cheap to change because', decision.mustAskBecause)}
      </dl>
      <div class="options">${decision.options.map((option) => renderOption(decision, option))}</div>
      ${renderRecommendation(decision, isReconfirmation)}
      ${card.restsOn.length > 0 && renderBasis(card.restsOn)}
      ${renderReplyHint(decision, isReconfirmation)}
    </article>`;
}

function stake(label: string, value: string | undefined): SafeHtml | false {
  return value !== undefined && value !== '' && html`<div><dt>${label}</dt><dd>${value}</dd></div>`;
}

function hardeningText(decision: Decision): string | undefined {
  if (decision.hardensWhen === undefined) return undefined;
  return decision.hardensAtSlice === undefined
    ? decision.hardensWhen
    : `${decision.hardensWhen} That happens when ${decision.hardensAtSlice} merges.`;
}

function renderReconfirmationReasons(card: DecisionCard): SafeHtml {
  return html`
    <div class="reconfirm">
      <strong>The ground under this decision has moved:</strong>
      <ul>${card.reconfirmationReasons.map((reason) => html`<li>${reason}</li>`)}</ul>
    </div>`;
}

function renderOption(decision: Decision, option: DecisionOption): SafeHtml {
  const isChosen = decision.chosen === option.key;
  const isRecommended = decision.chosen === undefined && decision.recommended === option.key;
  const emphasis = isChosen || isRecommended ? 'option--preferred' : '';

  return html`
    <section class="option ${emphasis}">
      <header class="option__head">
        <span class="option__key">${option.key}</span>
        <h4>${option.name}</h4>
        ${isRecommended && html`<span class="tag">Recommended</span>`}
        ${isChosen && html`<span class="tag">Current choice</span>`}
      </header>
      <p>${option.summary}</p>
      ${pointList('gain', 'You gain', option.gains)}
      ${pointList('cost', 'You give up', option.costs)}
      ${
        option.risks.length > 0 &&
        html`
          <ul class="points points--risk" aria-label="Risks">
            ${option.risks.map(
              (risk) => html`
                <li>
                  ${risk.risk}
                  <span class="risk__levels">
                    ${levelScale('Likelihood', risk.likelihood)}
                    ${levelScale('Impact', risk.impact)}
                  </span>
                </li>`,
            )}
          </ul>`
      }
      <footer class="option__foot">
        ${effortScale(option.effort)}
        <div>${reversalMeter(option.reversal.cost)}</div>
        <p class="option__undo">${option.reversal.how}</p>
      </footer>
    </section>`;
}

function pointList(
  kind: 'gain' | 'cost',
  label: string,
  points: readonly string[],
): SafeHtml | false {
  return (
    points.length > 0 &&
    html`
      <ul class="points points--${kind}" aria-label="${label}">
        ${points.map((point) => html`<li>${point}</li>`)}
      </ul>`
  );
}

function renderRecommendation(decision: Decision, isReconfirmation: boolean): SafeHtml | false {
  if (decision.rationale === undefined) return false;
  const lead = isReconfirmation
    ? `Chosen ${decision.chosen ?? ''} on ${decision.decidedOn ?? ''} by ${decision.decidedBy === 'agent' ? 'the agent' : 'you'}.`
    : `Recommendation: ${decision.recommended ?? ''}.`;

  return html`
    <p class="recommendation">
      <strong>${lead}</strong> ${decision.rationale}
      ${decision.confidence !== undefined && levelScale('Confidence', decision.confidence)}
    </p>`;
}

function renderBasis(restsOn: readonly Context[]): SafeHtml {
  return html`
    <div class="basis">
      <h4>Rests on</h4>
      <ul>
        ${restsOn.map(
          (context) => html`
            <li class="basis__item basis__item--${context.status}">
              ${recordId(context.id)} <span class="kind">${context.kind}</span>
              ${context.statement}
              ${context.status === 'invalidated' && html`<span class="tag tag--alert">No longer true</span>`}
            </li>`,
        )}
      </ul>
    </div>`;
}

function renderReplyHint(decision: Decision, isReconfirmation: boolean): SafeHtml {
  const optionKeys = decision.options.map((option) => option.key);
  const [firstKey = 'a', ...otherKeys] = isReconfirmation
    ? ['keep', ...optionKeys.filter((key) => key !== decision.chosen)]
    : [
        decision.recommended ?? optionKeys[0] ?? 'a',
        ...optionKeys.filter((key) => key !== decision.recommended),
      ];

  return html`
    <p class="reply">
      To answer, reply <kbd>${decision.id} ${firstKey}</kbd>
      ${otherKeys.length > 0 && `(or ${otherKeys.join(', ')})`}, or say what is missing.
    </p>`;
}
