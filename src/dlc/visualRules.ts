import type { Finding } from './finding.ts';
import type { Decision, RecordSet, Sample, Story } from './records.ts';

/**
 * Reports pictures, samples, and criteria ratings that cannot be drawn as written: stories that
 * repeat a step, ragged sample rows, and options that leave a criterion unrated. Also warns
 * when a decision put to the user would be described instead of shown.
 */
export function checkVisuals(records: RecordSet): Finding[] {
  return [
    ...records.problems.flatMap((problem) => [
      ...(problem.picture === undefined ? [] : checkStory(problem.id, 'picture', problem.picture)),
      ...(problem.proposal === undefined
        ? []
        : checkStory(problem.id, 'proposal', problem.proposal)),
      ...(problem.mechanism === undefined
        ? []
        : checkStory(problem.id, 'mechanism', problem.mechanism)),
      ...problem.measures
        .filter((measure) => measure.outOf !== undefined && measure.value > measure.outOf)
        .map(
          (measure): Finding => ({
            severity: 'error',
            subject: problem.id,
            message: `measures ${measure.value} out of ${measure.outOf}; a part cannot exceed its whole`,
          }),
        ),
    ]),
    ...records.decisions.flatMap(checkDecisionVisuals),
  ];
}

/** A decision cannot be compared by eye with fewer criteria than this. */
const FEWEST_CRITERIA_TO_COMPARE = 2;

function checkDecisionVisuals(decision: Decision): Finding[] {
  const findings: Finding[] = [];
  const report = (message: string, severity: Finding['severity'] = 'error'): void => {
    findings.push({ severity, subject: decision.id, message });
  };

  if (decision.status === 'open') {
    if (decision.criteria.length < FEWEST_CRITERIA_TO_COMPARE) {
      report('is put to the user without criteria to compare the options on', 'warning');
    }
    const unshownKeys = decision.options
      .filter((option) => option.picture === undefined && option.sample === undefined)
      .map((option) => option.key);
    if (unshownKeys.length > 0) {
      report(
        `only describes option ${unshownKeys.join(', ')}; add a picture or a sample to show it`,
        'warning',
      );
    }
  }

  if (decision.today !== undefined) {
    findings.push(...checkStory(decision.id, 'today', decision.today));
  }
  const criterionIds = decision.criteria.map((criterion) => criterion.id);
  for (const duplicate of findDuplicates(criterionIds)) {
    report(`declares the criterion "${duplicate}" twice`);
  }

  for (const option of decision.options) {
    const place = `option ${option.key}`;
    if (option.picture !== undefined) {
      findings.push(...checkStory(decision.id, `${place} picture`, option.picture));
    }
    if (option.sample !== undefined) {
      findings.push(...checkSample(decision.id, `${place} sample`, option.sample));
    }

    const ratedIds = option.ratings.map((rating) => rating.criterion);
    for (const duplicate of findDuplicates(ratedIds)) {
      report(`${place} rates the criterion "${duplicate}" twice`);
    }
    for (const ratedId of new Set(ratedIds)) {
      if (!criterionIds.includes(ratedId)) {
        report(`${place} rates "${ratedId}", which is not one of the decision's criteria`);
      }
    }
    const unrated = criterionIds.filter((id) => !ratedIds.includes(id));
    if (unrated.length > 0) {
      report(`${place} does not rate ${unrated.join(', ')}; every option rates every criterion`);
    }
  }
  return findings;
}

function checkStory(subject: string, place: string, story: Story): Finding[] {
  return findDuplicates(story.steps.map((step) => step.id)).map((duplicate) => ({
    severity: 'error',
    subject,
    message: `${place} has two steps "${duplicate}"`,
  }));
}

function checkSample(subject: string, place: string, sample: Sample): Finding[] {
  const raggedRowCount = sample.rows.filter((row) => row.length !== sample.columns.length).length;
  if (raggedRowCount === 0) return [];
  return [
    {
      severity: 'error',
      subject,
      message: `${place} has ${raggedRowCount} rows whose cell count differs from its ${sample.columns.length} columns`,
    },
  ];
}

function findDuplicates(values: readonly string[]): string[] {
  return [...new Set(values.filter((value, index) => values.indexOf(value) !== index))];
}
