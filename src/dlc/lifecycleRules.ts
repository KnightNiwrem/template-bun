import {
  findOption,
  isCheapToReverse,
  describeReconfirmationReason,
  reconfirmationReasons,
  reversalCostAtStake,
} from './decisionStanding.ts';
import type { Finding } from './finding.ts';
import type { Decision, RecordSet, Slice } from './records.ts';
import { classifyReviewLoad, REVIEW_BUDGET } from './reviewBudget.ts';

/**
 * Reports records that break the lifecycle's working rules: who may decide what, what a decision
 * must record before it is relied on, and how large a slice may be.
 *
 * @param today the current date as YYYY-MM-DD, used to find decisions past their review date
 */
export function checkLifecycleRules(records: RecordSet, today: string): Finding[] {
  return [
    ...records.decisions.flatMap((decision) => checkDecision(decision, records, today)),
    ...records.slices.flatMap((slice) => checkSlice(slice, records)),
  ];
}

function checkDecision(decision: Decision, records: RecordSet, today: string): Finding[] {
  const findings: Finding[] = [];
  const report = (severity: Finding['severity'], message: string): void => {
    findings.push({ severity, subject: decision.id, message });
  };
  const requireFields = (fields: readonly (keyof Decision)[], purpose: string): void => {
    const missing = fields.filter((field) => decision[field] === undefined);
    if (missing.length > 0) report('error', `needs ${missing.join(', ')} ${purpose}`);
  };

  const optionKeys = decision.options.map((option) => option.key);
  if (new Set(optionKeys).size !== optionKeys.length) {
    report('error', 'has two options with the same key');
  }
  for (const field of ['recommended', 'chosen'] as const) {
    const key = decision[field];
    if (key !== undefined && findOption(decision, key) === undefined) {
      report('error', `${field} refers to unknown option "${key}"`);
    }
  }
  if (decision.hardensAtSlice !== undefined && decision.hardensWhen === undefined) {
    report('error', 'needs hardensWhen to say what makes it costlier after hardensAtSlice');
  }

  switch (decision.status) {
    case 'open':
      requireFields(
        ['recommended', 'rationale'],
        'so the user confirms a recommendation instead of choosing from a menu',
      );
      if (decision.chosen !== undefined || decision.decidedBy !== undefined) {
        report('error', 'is open but records a choice; set its status to tentative');
      }
      if (
        isCheapToReverse(reversalCostAtStake(decision)) &&
        decision.mustAskBecause === undefined
      ) {
        report(
          'warning',
          'is cheap to change: decide it and record it as tentative, or give mustAskBecause',
        );
      }
      break;
    case 'tentative':
      requireFields(['chosen', 'decidedBy', 'decidedOn', 'rationale'], 'once it is decided');
      if (decision.revisitWhen.length === 0) {
        report('error', 'needs a revisitWhen condition so later readers know when to reopen it');
      }
      if (decision.decidedBy === 'agent') checkAgentAuthority(decision, report);
      break;
    case 'firm':
      requireFields(['chosen', 'decidedOn', 'firmBecause'], 'before it can bind later work');
      if (decision.decidedBy !== 'user') report('error', 'can only be made firm by the user');
      break;
    case 'superseded':
      requireFields(['supersededBy'], 'to name the decision now in force');
      break;
    case 'retired':
      break;
  }

  for (const reason of reconfirmationReasons(decision, records, today)) {
    report('warning', `needs re-confirmation: ${describeReconfirmationReason(reason)}`);
  }
  return findings;
}

function checkAgentAuthority(
  decision: Decision,
  report: (severity: Finding['severity'], message: string) => void,
): void {
  const reversalCost = reversalCostAtStake(decision);
  if (!isCheapToReverse(reversalCost)) {
    report('error', `was decided by the agent but is ${reversalCost} to reverse; ask the user`);
  }
  if (decision.mustAskBecause !== undefined) {
    report('error', 'was decided by the agent although mustAskBecause reserves it for the user');
  }
}

function checkSlice(slice: Slice, records: RecordSet): Finding[] {
  const findings: Finding[] = [];
  const report = (severity: Finding['severity'], message: string): void => {
    findings.push({ severity, subject: slice.id, message });
  };

  if (slice.status === 'dropped') return findings;
  const isMerged = slice.status === 'merged';

  if (!isMerged) {
    const reviewLoad = classifyReviewLoad(slice.estimatedLines);
    if (reviewLoad === 'red-flag') {
      report(
        'error',
        `estimates ${slice.estimatedLines} lines, above the ${REVIEW_BUDGET.redFlagAboveLines}-line red flag; split it`,
      );
    } else if (reviewLoad === 'yellow-flag') {
      report(
        'warning',
        `estimates ${slice.estimatedLines} lines, above the ${REVIEW_BUDGET.yellowFlagAboveLines}-line yellow flag; consider splitting it`,
      );
    }
  }

  for (const decision of records.decisions) {
    if (!slice.reliesOn.includes(decision.id)) continue;
    if (decision.status === 'open') {
      if (slice.status === 'planned') {
        report('warning', `is blocked until ${decision.id} is answered`);
      } else {
        report('error', `is ${slice.status} but relies on ${decision.id}, which is still open`);
      }
    } else if (!isMerged && (decision.status === 'superseded' || decision.status === 'retired')) {
      report('warning', `relies on ${decision.id}, which is ${decision.status}`);
    }
  }

  if (isMerged) return findings;
  for (const dependency of records.slices) {
    if (slice.dependsOn.includes(dependency.id) && dependency.status === 'dropped') {
      report('warning', `depends on ${dependency.id}, which was dropped`);
    }
  }
  const problem = records.problems.find((candidate) => candidate.id === slice.problem);
  if (problem?.status === 'resolved' || problem?.status === 'invalidated') {
    report('warning', `is still ${slice.status} although its problem is ${problem.status}`);
  }
  return findings;
}
