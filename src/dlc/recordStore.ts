import { basename, join } from 'node:path';
import type { z } from 'zod';
import type { Finding } from './finding.ts';
import {
  contextSchema,
  decisionSchema,
  problemSchema,
  type RecordSet,
  sliceSchema,
} from './records.ts';

export const DEFAULT_RECORDS_DIRECTORY = 'dlc';

export type LoadedRecords = { records: RecordSet; findings: Finding[] };

/**
 * Reads every record under `recordsDirectory`. Files that cannot be read as their record type are
 * reported as findings and left out of the result, so one bad file does not hide the rest.
 */
export async function loadRecords(recordsDirectory: string): Promise<LoadedRecords> {
  const findings: Finding[] = [];
  const records: RecordSet = {
    problems: await loadRecordFolder(join(recordsDirectory, 'problems'), problemSchema, findings),
    contexts: await loadRecordFolder(join(recordsDirectory, 'context'), contextSchema, findings),
    decisions: await loadRecordFolder(
      join(recordsDirectory, 'decisions'),
      decisionSchema,
      findings,
    ),
    slices: await loadRecordFolder(join(recordsDirectory, 'slices'), sliceSchema, findings),
  };
  return { records, findings };
}

async function loadRecordFolder<Schema extends z.ZodType<{ id: string }>>(
  folder: string,
  schema: Schema,
  findings: Finding[],
): Promise<z.infer<Schema>[]> {
  const loaded: z.infer<Schema>[] = [];
  const filePathById = new Map<string, string>();

  for (const filePath of await listYamlFiles(folder)) {
    const record = await readRecordFile(filePath, schema, findings);
    if (record === undefined) continue;

    const earlierFilePath = filePathById.get(record.id);
    if (earlierFilePath !== undefined) {
      findings.push({
        severity: 'error',
        subject: filePath,
        message: `duplicates the ID ${record.id} already used by ${earlierFilePath}`,
      });
      continue;
    }
    if (!basename(filePath).startsWith(`${record.id}-`)) {
      findings.push({
        severity: 'error',
        subject: filePath,
        message: `file name must start with its record ID, "${record.id}-"`,
      });
    }
    filePathById.set(record.id, filePath);
    loaded.push(record);
  }
  return loaded;
}

async function listYamlFiles(folder: string): Promise<string[]> {
  const filePaths: string[] = [];
  try {
    for await (const fileName of new Bun.Glob('*.yaml').scan({ cwd: folder })) {
      filePaths.push(join(folder, fileName));
    }
  } catch (error) {
    if (isMissingDirectoryError(error)) return [];
    throw error;
  }
  return filePaths.sort();
}

function isMissingDirectoryError(error: unknown): boolean {
  return error instanceof Error && 'code' in error && error.code === 'ENOENT';
}

async function readRecordFile<Schema extends z.ZodType>(
  filePath: string,
  schema: Schema,
  findings: Finding[],
): Promise<z.infer<Schema> | undefined> {
  let parsedYaml: unknown;
  try {
    parsedYaml = Bun.YAML.parse(await Bun.file(filePath).text());
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    findings.push({
      severity: 'error',
      subject: filePath,
      message: `is not valid YAML: ${reason}`,
    });
    return undefined;
  }

  const result = schema.safeParse(parsedYaml);
  if (result.success) return result.data;

  for (const issue of result.error.issues) {
    const fieldPath = issue.path.length > 0 ? `${issue.path.join('.')}: ` : '';
    findings.push({
      severity: 'error',
      subject: filePath,
      message: `${fieldPath}${issue.message}`,
    });
  }
  return undefined;
}
