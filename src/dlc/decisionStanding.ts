import {
  type Decision,
  type DecisionOption,
  REVERSAL_COSTS,
  type RecordSet,
  type ReversalCost,
} from './records.ts';

/** Negative when `left` is cheaper to reverse than `right`. */
export function compareReversalCost(left: ReversalCost, right: ReversalCost): number {
  return REVERSAL_COSTS.indexOf(left) - REVERSAL_COSTS.indexOf(right);
}

/** Whether a choice can be changed within one small pull request. */
export function isCheapToReverse(cost: ReversalCost): boolean {
  return compareReversalCost(cost, 'cheap') <= 0;
}

export function findOption(
  decision: Decision,
  key: string | undefined,
): DecisionOption | undefined {
  return decision.options.find((option) => option.key === key);
}

/**
 * The reversal cost the user is exposed to: that of the chosen option, else of the recommended
 * option the work would proceed on, else of the costliest option on the table.
 */
export function reversalCostAtStake(decision: Decision): ReversalCost {
  const optionInForce =
    findOption(decision, decision.chosen) ?? findOption(decision, decision.recommended);
  if (optionInForce !== undefined) return optionInForce.reversal.cost;

  return decision.options
    .map((option) => option.reversal.cost)
    .reduce((costliest, cost) => (compareReversalCost(cost, costliest) > 0 ? cost : costliest));
}

/**
 * Why a decision in force should be put back in front of the user: the ground it was made on has
 * moved. An empty list means it still stands as recorded.
 */
export function reconfirmationReasons(
  decision: Decision,
  records: RecordSet,
  today: string,
): string[] {
  if (decision.status !== 'tentative' && decision.status !== 'firm') return [];

  const reasons: string[] = [];
  if (decision.reviewBy !== undefined && decision.reviewBy < today) {
    reasons.push(`its review date ${decision.reviewBy} has passed`);
  }
  for (const context of records.contexts) {
    if (decision.restsOn.includes(context.id) && context.status === 'invalidated') {
      reasons.push(`it rests on ${context.id}, which has been invalidated`);
    }
  }
  const problem = records.problems.find((candidate) => candidate.id === decision.problem);
  if (problem?.status === 'invalidated') {
    reasons.push(`its problem ${problem.id} has been invalidated`);
  }
  return reasons;
}
