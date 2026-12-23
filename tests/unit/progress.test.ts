import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { BackupError, createBackup, readBackup } from '../../src/lib/progress/backup';
import { createDexieStore } from '../../src/lib/progress/dexie-store';
import type { ProgressStore, Workout } from '../../src/lib/progress/types';

const workout = (id: string, loggedAt = '2026-01-05T10:00:00.000Z'): Workout => ({
  id,
  date: loggedAt.slice(0, 10),
  loggedAt,
  exerciseId: null,
  exerciseName: 'Row',
  sets: [{ weightKg: 22.5, reps: 10, repsLeft: null }],
});

let store: ProgressStore;
let count = 0;
beforeEach(() => {
  store = createDexieStore(`test-${count++}`);
});

async function fill(target: ProgressStore) {
  await target.completeLesson('sets-reps-and-rest');
  await target.recordAnswer({ questionId: 'q1', lessonId: 'sets-reps-and-rest', correct: false });
  await target.setTask('srr-task', true);
  await target.saveWorkout(workout('a'));
}

describe('progress store', () => {
  it('keeps the first completion date when a lesson is repeated', async () => {
    await store.completeLesson('x');
    const [first] = await store.lessons();
    await new Promise((resolve) => setTimeout(resolve, 5));
    await store.completeLesson('x');
    expect(await store.lessons()).toEqual([first]);
  });

  it('returns the newest workout first', async () => {
    await store.saveWorkout(workout('old', '2026-01-01T10:00:00.000Z'));
    await store.saveWorkout(workout('new', '2026-02-01T10:00:00.000Z'));
    expect((await store.workouts()).map((item) => item.id)).toEqual(['new', 'old']);
  });

  it('restores a backup into another store exactly', async () => {
    await fill(store);
    const other = createDexieStore(`test-${count++}`);
    await other.saveWorkout(workout('replaced'));
    await other.replaceAll(readBackup(createBackup(await store.exportAll())));
    expect(await other.exportAll()).toEqual(await store.exportAll());
  });

  it('changes nothing when a restore fails part way', async () => {
    await fill(store);
    const before = await store.exportAll();
    const broken = { ...before, workouts: [workout('dup'), workout('dup')] };
    await expect(store.replaceAll(broken)).rejects.toThrow();
    expect(await store.exportAll()).toEqual(before);
  });
});

describe('readBackup', () => {
  const good = { lessons: [], answers: [], tasks: [], workouts: [workout('a')] };
  const file = (data: unknown, extra = {}) =>
    JSON.stringify({ app: 'selffitness', version: 1, data, ...extra });

  it('accepts a valid file', () => {
    expect(readBackup(file(good))).toEqual(good);
  });

  it.each([
    ['not JSON', 'hello', /not a backup/],
    ['another app', file(good, { app: 'other' }), /not a backup/],
    ['a newer version', file(good, { version: 2 }), /newer version/],
    ['a missing list', file({ ...good, tasks: undefined }), /damaged/],
    ['a repeated workout', file({ ...good, workouts: [workout('a'), workout('a')] }), /damaged/],
    ['a negative weight', file({ ...good, workouts: [{ ...workout('a'), sets: [{ weightKg: -5, reps: 5, repsLeft: null }] }] }), /damaged/],
    ['an impossible date', file({ ...good, workouts: [{ ...workout('a'), date: '2026-13-40' }] }), /damaged/],
  ])('rejects %s', (_name, contents, message) => {
    expect(() => readBackup(contents)).toThrow(BackupError);
    expect(() => readBackup(contents)).toThrow(message);
  });
});
