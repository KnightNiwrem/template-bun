import type { Finding } from './finding.ts';
import type { RecordSet } from './records.ts';

/**
 * Warns when a problem that is being worked on cannot be briefed: the briefing opens with how
 * things go today and what is proposed, so a problem at the top of a board needs both pictures.
 */
export function checkBriefingReadiness(records: RecordSet): Finding[] {
  const findings: Finding[] = [];
  const worked = new Set([
    ...records.decisions.map((decision) => decision.problem),
    ...records.slices.map((slice) => slice.problem),
  ]);
  const hasWorkUnder = (problemId: string): boolean =>
    worked.has(problemId) ||
    records.problems.some((part) => part.partOf === problemId && hasWorkUnder(part.id));

  for (const problem of records.problems) {
    const isOpen = problem.status === 'draft' || problem.status === 'accepted';
    if (!isOpen || problem.partOf !== undefined) continue;

    if (problem.picture === undefined) {
      findings.push({
        severity: 'warning',
        subject: problem.id,
        message: 'has no picture of how things go today, which is what its briefing opens with',
      });
    }
    if (problem.proposal === undefined && hasWorkUnder(problem.id)) {
      findings.push({
        severity: 'warning',
        subject: problem.id,
        message:
          'has decisions or slices but no proposal, so its briefing cannot say what is being built',
      });
    }
  }
  return findings;
}
