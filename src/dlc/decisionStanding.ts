import {
  type Context,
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
 * The option the user is steered towards when a decision is put to them: the recommendation,
 * else the choice in force. The two differ when the ground under a decision has moved and
 * something else is now advised.
 */
export function proposedOption(decision: Decision): DecisionOption | undefined {
  return findOption(decision, decision.recommended) ?? findOption(decision, decision.chosen);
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

/** One way the ground a decision was made on has moved. */
export type ReconfirmationReason =
  | { kind: 'review-date-passed'; reviewBy: string }
  | { kind: 'basis-invalidated'; context: Context }
  | { kind: 'problem-invalidated'; problemId: string };

/**
 * Why a decision in force should be put back in front of the user: the ground it was made on has
 * moved. An empty list means it still stands as recorded.
 */
export function reconfirmationReasons(
  decision: Decision,
  records: RecordSet,
  today: string,
): ReconfirmationReason[] {
  if (decision.status !== 'tentative' && decision.status !== 'firm') return [];

  const reasons: ReconfirmationReason[] = [];
  if (decision.reviewBy !== undefined && decision.reviewBy < today) {
    reasons.push({ kind: 'review-date-passed', reviewBy: decision.reviewBy });
  }
  for (const context of records.contexts) {
    if (decision.restsOn.includes(context.id) && context.status === 'invalidated') {
      reasons.push({ kind: 'basis-invalidated', context });
    }
  }
  const problem = records.problems.find((candidate) => candidate.id === decision.problem);
  if (problem?.status === 'invalidated') {
    reasons.push({ kind: 'problem-invalidated', problemId: problem.id });
  }
  return reasons;
}

/** A reason to re-confirm, worded by record ID for someone working in the records. */
export function describeReconfirmationReason(reason: ReconfirmationReason): string {
  switch (reason.kind) {
    case 'review-date-passed':
      return `its review date ${reason.reviewBy} has passed`;
    case 'basis-invalidated':
      return `it rests on ${reason.context.id}, which has been invalidated`;
    case 'problem-invalidated':
      return `its problem ${reason.problemId} has been invalidated`;
  }
}
