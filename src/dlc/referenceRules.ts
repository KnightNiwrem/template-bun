import type { Finding } from './finding.ts';
import type { RecordSet, Slice } from './records.ts';

/** Reports references between records that point at nothing, at themselves, or in a circle. */
export function checkReferences(records: RecordSet): Finding[] {
  const findings: Finding[] = [];
  const problemIds = idsOf(records.problems);
  const contextIds = idsOf(records.contexts);
  const decisionIds = idsOf(records.decisions);
  const sliceIds = idsOf(records.slices);

  const requireKnown = (subject: string, field: string, id: string, known: Set<string>): void => {
    if (id === subject) {
      findings.push({ severity: 'error', subject, message: `${field} refers to itself` });
    } else if (!known.has(id)) {
      findings.push({ severity: 'error', subject, message: `${field} refers to unknown ${id}` });
    }
  };

  for (const context of records.contexts) {
    for (const id of context.relatesTo) requireKnown(context.id, 'relatesTo', id, problemIds);
  }
  for (const decision of records.decisions) {
    requireKnown(decision.id, 'problem', decision.problem, problemIds);
    for (const id of decision.restsOn) requireKnown(decision.id, 'restsOn', id, contextIds);
    if (decision.hardensAtSlice !== undefined) {
      requireKnown(decision.id, 'hardensAtSlice', decision.hardensAtSlice, sliceIds);
    }
    if (decision.supersededBy !== undefined) {
      requireKnown(decision.id, 'supersededBy', decision.supersededBy, decisionIds);
    }
  }
  for (const slice of records.slices) {
    requireKnown(slice.id, 'problem', slice.problem, problemIds);
    for (const id of slice.dependsOn) requireKnown(slice.id, 'dependsOn', id, sliceIds);
    for (const id of slice.reliesOn) requireKnown(slice.id, 'reliesOn', id, decisionIds);
  }

  for (const sliceId of findSlicesInDependencyCycles(records.slices)) {
    findings.push({
      severity: 'error',
      subject: sliceId,
      message: 'dependsOn forms a cycle, so no slice in it can merge first',
    });
  }
  return findings;
}

function idsOf(records: readonly { id: string }[]): Set<string> {
  return new Set(records.map((record) => record.id));
}

/** Returns the IDs of slices that can reach themselves by following `dependsOn`. */
function findSlicesInDependencyCycles(slices: readonly Slice[]): string[] {
  const dependencyIdsBySliceId = new Map(slices.map((slice) => [slice.id, slice.dependsOn]));

  const reachesItself = (startId: string): boolean => {
    const visited = new Set<string>();
    const pending = [...(dependencyIdsBySliceId.get(startId) ?? [])];
    for (let id = pending.pop(); id !== undefined; id = pending.pop()) {
      if (id === startId) return true;
      if (visited.has(id)) continue;
      visited.add(id);
      pending.push(...(dependencyIdsBySliceId.get(id) ?? []));
    }
    return false;
  };

  return slices.map((slice) => slice.id).filter(reachesItself);
}
