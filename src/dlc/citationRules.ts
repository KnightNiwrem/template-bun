import { join } from 'node:path';
import type { Finding } from './finding.ts';
import { runGit, splitNulTerminated } from './git.ts';
import type { Decision, RecordSet } from './records.ts';

/**
 * A rule written into code, documentation, or agent instructions cites the record it comes from
 * as `dlc:` followed by the record ID. The citation keeps the rule tied to its reason: when the
 * decision behind it is replaced, or the context behind it stops being true, the rule is reported
 * instead of living on as an unexplained invariant.
 */
export type Citation = { recordId: string; filePath: string; lineNumber: number };

const CITATION_PATTERN = /\bdlc:([PCDS]-\d{3,})\b/g;

/** Files larger than this are skipped; rules are written in source and prose, not in data. */
const LARGEST_SCANNED_FILE_BYTES = 1_000_000;

export function findCitations(filePath: string, fileText: string): Citation[] {
  return fileText.split('\n').flatMap((line, lineIndex) =>
    [...line.matchAll(CITATION_PATTERN)].map((match) => ({
      recordId: match[1] ?? '',
      filePath,
      lineNumber: lineIndex + 1,
    })),
  );
}

/** Finds the citations in every text file that git tracks in `repositoryDirectory`. */
export async function collectTrackedCitations(repositoryDirectory: string): Promise<Citation[]> {
  const trackedPaths = splitNulTerminated(await runGit(repositoryDirectory, ['ls-files', '-z']));
  const citations: Citation[] = [];

  for (const path of trackedPaths) {
    const file = Bun.file(join(repositoryDirectory, path));
    if (!(await file.exists()) || file.size > LARGEST_SCANNED_FILE_BYTES) continue;
    const bytes = await file.bytes();
    if (bytes.includes(0)) continue; // binary content holds no written rules
    citations.push(...findCitations(path, new TextDecoder().decode(bytes)));
  }
  return citations;
}

/** Reports citations of records that are missing or no longer in force. */
export function checkCitations(citations: readonly Citation[], records: RecordSet): Finding[] {
  const lapseByRecordId = describeLapses(records);

  return citations.flatMap((citation): Finding[] => {
    const subject = `${citation.filePath}:${citation.lineNumber}`;
    if (!lapseByRecordId.has(citation.recordId)) {
      return [
        { severity: 'error', subject, message: `cites ${citation.recordId}, which does not exist` },
      ];
    }
    const lapse = lapseByRecordId.get(citation.recordId);
    if (lapse === undefined) return [];
    return [
      {
        severity: 'warning',
        subject,
        message: `cites ${citation.recordId}, which ${lapse}; the rule here may have outlived its reason`,
      },
    ];
  });
}

/** Maps every record ID to how the record stopped being in force, or to undefined if it has not. */
function describeLapses(records: RecordSet): Map<string, string | undefined> {
  const lapseByRecordId = new Map<string, string | undefined>();
  for (const record of [...records.problems, ...records.contexts]) {
    lapseByRecordId.set(record.id, record.status === 'invalidated' ? 'was invalidated' : undefined);
  }
  for (const decision of records.decisions) {
    lapseByRecordId.set(decision.id, describeDecisionLapse(decision));
  }
  for (const slice of records.slices) lapseByRecordId.set(slice.id, undefined);
  return lapseByRecordId;
}

function describeDecisionLapse(decision: Decision): string | undefined {
  if (decision.status === 'superseded') {
    return `was superseded by ${decision.supersededBy ?? 'another decision'}`;
  }
  return decision.status === 'retired' ? 'was retired' : undefined;
}
