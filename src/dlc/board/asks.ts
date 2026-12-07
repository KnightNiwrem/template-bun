import { proposedOption } from '../decisionStanding.ts';
import type { Context, Problem, ReversalCost } from '../records.ts';
import type { Board, DecisionCard, PlanStep } from './boardModel.ts';

/**
 * What the board asks of the user, in the order it should be dealt with: first whether the
 * problem is understood, since everything rests on that, then decisions with the costliest to
 * undo first, then questions only the user can answer, then pull requests open for review.
 */
export type Ask =
  | { kind: 'confirm-problems'; problems: Problem[] }
  | { kind: 'decide'; card: DecisionCard }
  | { kind: 'answer'; question: Context }
  | { kind: 'review'; steps: PlanStep[] };

export function listAsks(board: Board): Ask[] {
  const unconfirmedProblems = [board.problem, ...board.subProblems].filter(
    (problem) => problem.status === 'draft',
  );
  const openForReview = board.plan.filter((step) => step.slice.status === 'in-review');
  return [
    ...(unconfirmedProblems.length === 0
      ? []
      : [{ kind: 'confirm-problems' as const, problems: unconfirmedProblems }]),
    ...cardsNeedingTheUser(board).map((card) => ({ kind: 'decide' as const, card })),
    ...board.openQuestions.map((question) => ({ kind: 'answer' as const, question })),
    ...(openForReview.length === 0 ? [] : [{ kind: 'review' as const, steps: openForReview }]),
  ];
}

/** "4 things need you", counted in words a person would say. */
export function describeAskCount(asks: readonly Ask[]): string {
  if (asks.length === 0) return 'Nothing is waiting on you';
  return asks.length === 1 ? 'One thing needs you' : `${asks.length} things need you`;
}

/**
 * What undoing the answer the briefing proposes would cost. It is the cost shown beside an ask,
 * so that a change of course to an option that is hard to undo is not shown as a cheap one.
 */
export function reversalCostOfProposedAnswer(card: DecisionCard): ReversalCost {
  return proposedOption(card.decision)?.reversal.cost ?? card.reversalCost;
}

/** Cards for the decisions the user is asked to answer or re-confirm, most demanding first. */
export function cardsNeedingTheUser(board: Board): DecisionCard[] {
  return board.decisionCards.filter(
    (card) => card.lane === 'awaiting-answer' || card.lane === 'awaiting-reconfirmation',
  );
}

/** Decisions already taken and still in force, costliest to undo first. */
export function cardsInForce(board: Board): DecisionCard[] {
  return board.decisionCards.filter(
    (card) =>
      card.lane === 'decided-by-agent' || card.lane === 'decided-with-user' || card.lane === 'firm',
  );
}

/**
 * The titles of the unmerged slices that wait on `card`: those that rely on the decision, and
 * those that depend on a slice held up by it.
 */
export function workHeldUpBy(board: Board, card: DecisionCard): string[] {
  return board.plan
    .filter(
      (step) =>
        step.slice.status !== 'merged' &&
        (step.blockedByDecisionIds.includes(card.decision.id) ||
          card.waitingSliceIds.includes(step.slice.id)),
    )
    .map((step) => step.slice.title);
}
