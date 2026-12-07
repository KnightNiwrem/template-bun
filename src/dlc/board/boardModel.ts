import {
  compareReversalCost,
  type ReconfirmationReason,
  reconfirmationReasons,
  reversalCostAtStake,
} from '../decisionStanding.ts';
import type { Context, Decision, Problem, RecordSet, ReversalCost, Slice } from '../records.ts';
import { classifyReviewLoad, type ReviewLoad } from '../reviewBudget.ts';

/**
 * What the board shows for one problem and the problems that are parts of it: their decisions
 * sorted into lanes by who must act, the context they rest on, and the slice plan. Rendering
 * starts in `boardHtml.ts`.
 */

/** Who has to act on a decision, from most to least demanding of the user's attention. */
export const DECISION_LANES = [
  'awaiting-answer',
  'awaiting-reconfirmation',
  'decided-by-agent',
  'decided-with-user',
  'firm',
  'history',
] as const;
export type DecisionLane = (typeof DECISION_LANES)[number];

export type DecisionCard = {
  decision: Decision;
  lane: DecisionLane;
  reversalCost: ReversalCost;
  /** Unmerged slices that rely on this decision. */
  waitingSliceIds: string[];
  reconfirmationReasons: ReconfirmationReason[];
  /** Context records the decision rests on. */
  restsOn: Context[];
  /**
   * Where in the merge order the slice that hardens this decision comes, counting from 1, when
   * the decision names one that is in the plan.
   */
  hardensAtMergePosition?: number;
};

export type PlanStep = {
  slice: Slice;
  reviewLoad: ReviewLoad;
  /**
   * Open decisions that keep the slice from starting: those it relies on, and those that any
   * slice it depends on is waiting for.
   */
  blockedByDecisionIds: string[];
  /** Decisions that become costlier to change once this slice merges. */
  hardeningDecisions: Decision[];
};

export type Board = {
  /** The problem the board is about. */
  problem: Problem;
  /** The problems that are parts of it, at any depth, in ID order. */
  subProblems: Problem[];
  asOf: string;
  /** Every decision for the problem, most demanding lane and costliest reversal first. */
  decisionCards: DecisionCard[];
  /** Active questions that only a person can answer. */
  openQuestions: Context[];
  /** Facts, assumptions, and constraints, including invalidated ones. */
  understanding: Context[];
  /** Slices in an order in which they can merge; dropped slices are left out. */
  plan: PlanStep[];
};

/**
 * Chooses the problem a board is about: the requested one, or the only problem still being worked
 * on. Throws with the available choices when that is ambiguous.
 */
export function selectBoardProblem(records: RecordSet, requestedProblemId?: string): Problem {
  if (requestedProblemId !== undefined) {
    const requested = records.problems.find((problem) => problem.id === requestedProblemId);
    if (requested === undefined) throw new Error(`There is no problem ${requestedProblemId}.`);
    return requested;
  }
  const inProgressIds = new Set(records.problems.filter(isInProgress).map((problem) => problem.id));
  const topLevel = records.problems.filter(
    (problem) =>
      inProgressIds.has(problem.id) &&
      (problem.partOf === undefined || !inProgressIds.has(problem.partOf)),
  );
  const [onlyProblem, ...otherProblems] = topLevel;
  if (onlyProblem === undefined) throw new Error('There is no draft or accepted problem to show.');
  if (otherProblems.length > 0) {
    const choices = topLevel.map((problem) => `${problem.id} (${problem.title})`).join(', ');
    throw new Error(`Several problems are in progress; name one of: ${choices}.`);
  }
  return onlyProblem;
}

function isInProgress(problem: Problem): boolean {
  return problem.status === 'draft' || problem.status === 'accepted';
}

/** Returns the problems that are parts of `problem`, directly or through other parts. */
function collectSubProblems(records: RecordSet, problem: Problem): Problem[] {
  const familyIds = new Set([problem.id]);
  for (let grew = true; grew; ) {
    grew = false;
    for (const candidate of records.problems) {
      if (candidate.partOf !== undefined && familyIds.has(candidate.partOf)) {
        if (!familyIds.has(candidate.id)) grew = true;
        familyIds.add(candidate.id);
      }
    }
  }
  return records.problems
    .filter((candidate) => candidate.id !== problem.id && familyIds.has(candidate.id))
    .sort((left, right) => left.id.localeCompare(right.id));
}

/** @param today the current date as YYYY-MM-DD */
export function buildBoard(records: RecordSet, problem: Problem, today: string): Board {
  const subProblems = collectSubProblems(records, problem);
  const familyIds = new Set([problem.id, ...subProblems.map((subProblem) => subProblem.id)]);
  const slices = records.slices.filter(
    (slice) => familyIds.has(slice.problem) && slice.status !== 'dropped',
  );
  const decisions = records.decisions.filter((decision) => familyIds.has(decision.problem));
  const contexts = records.contexts.filter((context) =>
    context.relatesTo.some((id) => familyIds.has(id)),
  );
  const isOpenQuestion = (context: Context): boolean =>
    context.kind === 'question' && context.status === 'active';

  const slicesInMergeOrder = orderForMerging(slices);
  const mergePositionOf = (sliceId: string | undefined): number | undefined => {
    const index = slicesInMergeOrder.findIndex((slice) => slice.id === sliceId);
    return index < 0 ? undefined : index + 1;
  };

  const decisionCards = decisions
    .map((decision): DecisionCard => {
      const reasons = reconfirmationReasons(decision, records, today);
      const hardensAtMergePosition = mergePositionOf(decision.hardensAtSlice);
      return {
        decision,
        lane: laneOf(decision, reasons),
        reversalCost: reversalCostAtStake(decision),
        waitingSliceIds: slices
          .filter((slice) => slice.status !== 'merged' && slice.reliesOn.includes(decision.id))
          .map((slice) => slice.id),
        reconfirmationReasons: reasons,
        restsOn: records.contexts.filter((context) => decision.restsOn.includes(context.id)),
        ...(hardensAtMergePosition === undefined ? {} : { hardensAtMergePosition }),
      };
    })
    .sort(compareAttention);

  return {
    problem,
    subProblems,
    asOf: today,
    decisionCards,
    openQuestions: contexts.filter(isOpenQuestion),
    understanding: contexts.filter((context) => context.kind !== 'question'),
    plan: slicesInMergeOrder.map((slice) => ({
      slice,
      reviewLoad: classifyReviewLoad(slice.estimatedLines),
      blockedByDecisionIds: decisions
        .filter(
          (decision) =>
            decision.status === 'open' &&
            sliceAndItsDependencies(slice, slices).some((needed) =>
              needed.reliesOn.includes(decision.id),
            ),
        )
        .map((decision) => decision.id),
      hardeningDecisions: decisions.filter(
        (decision) =>
          decision.hardensAtSlice === slice.id &&
          decision.status !== 'superseded' &&
          decision.status !== 'retired',
      ),
    })),
  };
}

/** Returns `slice` and every slice it depends on, directly or through other slices. */
function sliceAndItsDependencies(slice: Slice, slices: readonly Slice[]): Slice[] {
  const collected = new Map([[slice.id, slice]]);
  const pending = [slice];
  for (let current = pending.pop(); current !== undefined; current = pending.pop()) {
    for (const dependency of slices) {
      if (current.dependsOn.includes(dependency.id) && !collected.has(dependency.id)) {
        collected.set(dependency.id, dependency);
        pending.push(dependency);
      }
    }
  }
  return [...collected.values()];
}

function laneOf(
  decision: Decision,
  reasonsToReconfirm: readonly ReconfirmationReason[],
): DecisionLane {
  switch (decision.status) {
    case 'open':
      return 'awaiting-answer';
    case 'superseded':
    case 'retired':
      return 'history';
    case 'firm':
      return reasonsToReconfirm.length > 0 ? 'awaiting-reconfirmation' : 'firm';
    case 'tentative':
      if (reasonsToReconfirm.length > 0) return 'awaiting-reconfirmation';
      return decision.decidedBy === 'agent' ? 'decided-by-agent' : 'decided-with-user';
  }
}

/** Orders cards by lane, then costliest reversal, then most slices waiting, then ID. */
function compareAttention(left: DecisionCard, right: DecisionCard): number {
  return (
    DECISION_LANES.indexOf(left.lane) - DECISION_LANES.indexOf(right.lane) ||
    compareReversalCost(right.reversalCost, left.reversalCost) ||
    right.waitingSliceIds.length - left.waitingSliceIds.length ||
    left.decision.id.localeCompare(right.decision.id)
  );
}

/**
 * Orders slices so each comes after the slices it depends on, lowest ID first among those that are
 * ready. Slices caught in a dependency cycle are appended in ID order; `dlc check` reports them.
 */
function orderForMerging(slices: readonly Slice[]): Slice[] {
  const remaining = [...slices].sort((left, right) => left.id.localeCompare(right.id));
  const ordered: Slice[] = [];
  const placedIds = new Set<string>();
  const knownIds = new Set(slices.map((slice) => slice.id));

  while (remaining.length > 0) {
    const readyIndex = remaining.findIndex((slice) =>
      slice.dependsOn.every((id) => placedIds.has(id) || !knownIds.has(id)),
    );
    const [next] = remaining.splice(Math.max(readyIndex, 0), 1);
    if (next === undefined) break;
    ordered.push(next);
    placedIds.add(next.id);
  }
  return ordered;
}
