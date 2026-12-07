/** A problem found while loading or checking lifecycle records. */
export type Finding = {
  /** Errors make the records unusable or break a lifecycle rule; warnings need attention. */
  severity: 'error' | 'warning';
  /** The record ID or file path the finding is about. */
  subject: string;
  message: string;
};

export function hasErrors(findings: readonly Finding[]): boolean {
  return findings.some((finding) => finding.severity === 'error');
}

export function formatFinding(finding: Finding): string {
  return `${finding.severity.padEnd(7)} ${finding.subject}: ${finding.message}`;
}
