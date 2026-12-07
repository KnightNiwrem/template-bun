import type { Context, Problem } from '../records.ts';
import type { Board, DecisionCard } from './boardModel.ts';

/**
 * What the board asks of the user, in the order it should be dealt with: first whether the
 * problem is understood, since everything rests on that, then decisions with the costliest to
 * undo first, then questions only the user can answer.
 */
export type Ask =
  | { kind: 'confirm-problems'; problems: Problem[] }
  | { kind: 'decide'; card: DecisionCard }
  | { kind: 'answer'; question: Context };

export function listAsks(board: Board): Ask[] {
  const unconfirmedProblems = [board.problem, ...board.subProblems].filter(
    (problem) => problem.status === 'draft',
  );
  return [
    ...(unconfirmedProblems.length === 0
      ? []
      : [{ kind: 'confirm-problems' as const, problems: unconfirmedProblems }]),
    ...cardsNeedingTheUser(board).map((card) => ({ kind: 'decide' as const, card })),
    ...board.openQuestions.map((question) => ({ kind: 'answer' as const, question })),
  ];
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
