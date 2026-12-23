import type { ProgressData } from './types';

export const BACKUP_VERSION = 1;
const APP = 'selffitness';

export class BackupError extends Error {}

export function createBackup(data: ProgressData): string {
  return JSON.stringify(
    { app: APP, version: BACKUP_VERSION, savedAt: new Date().toISOString(), data },
    null,
    2,
  );
}

type Check = (value: unknown) => boolean;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const text: Check = (value) => typeof value === 'string' && value.length > 0;
const amount: Check = (value) => typeof value === 'number' && Number.isFinite(value) && value >= 0;
const count: Check = (value) => amount(value) && Number.isInteger(value);
const flag: Check = (value) => typeof value === 'boolean';
const time: Check = (value) => typeof value === 'string' && !Number.isNaN(Date.parse(value));
const day: Check = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && time(value);
const orNull = (check: Check): Check => (value) => value === null || check(value);
const shape = (fields: Record<string, Check>): Check => (value) =>
  isObject(value) && Object.entries(fields).every(([key, check]) => check(value[key]));
const listOf = (check: Check, min = 0): Check => (value) =>
  Array.isArray(value) && value.length >= min && value.every(check);
const uniqueBy = (key: string, check: Check): Check => (value) =>
  listOf(check)(value) &&
  new Set((value as Record<string, unknown>[]).map((item) => item[key])).size ===
    (value as unknown[]).length;

const isProgress = shape({
  lessons: uniqueBy('lessonId', shape({ lessonId: text, completedAt: time })),
  answers: uniqueBy(
    'id',
    shape({ id: text, questionId: text, lessonId: text, correct: flag, answeredAt: time }),
  ),
  tasks: uniqueBy('taskId', shape({ taskId: text, doneAt: time })),
  workouts: uniqueBy(
    'id',
    shape({
      id: text,
      date: day,
      loggedAt: time,
      exerciseId: orNull(text),
      exerciseName: text,
      sets: listOf(shape({ weightKg: amount, reps: count, repsLeft: orNull(count) }), 1),
    }),
  ),
});

export function readBackup(contents: string): ProgressData {
  let file: unknown;
  try {
    file = JSON.parse(contents);
  } catch {
    throw new BackupError('This file is not a backup. Choose the .json file you saved from this page.');
  }
  if (!isObject(file) || file.app !== APP) {
    throw new BackupError('This file is not a backup. Choose the .json file you saved from this page.');
  }
  if (typeof file.version !== 'number' || file.version > BACKUP_VERSION) {
    throw new BackupError('This backup was made by a newer version. Reload the app, then try again.');
  }
  if (!isProgress(file.data)) {
    throw new BackupError('This backup is damaged, so nothing was changed. Try an older one.');
  }
  return file.data as ProgressData;
}
