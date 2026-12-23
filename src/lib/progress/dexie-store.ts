import Dexie, { type EntityTable } from 'dexie';
import type {
  LessonResult,
  ProgressData,
  ProgressStore,
  QuizAnswer,
  TaskResult,
  Workout,
} from './types';

class ProgressDb extends Dexie {
  lessons!: EntityTable<LessonResult, 'lessonId'>;
  answers!: EntityTable<QuizAnswer, 'id'>;
  tasks!: EntityTable<TaskResult, 'taskId'>;
  workouts!: EntityTable<Workout, 'id'>;
  meta!: EntityTable<{ key: string; value: string }, 'key'>;

  constructor(name: string) {
    super(name);
    this.version(1).stores({
      lessons: 'lessonId',
      answers: 'id, questionId',
      tasks: 'taskId',
      workouts: 'id, loggedAt',
      meta: 'key',
    });
  }
}

const now = () => new Date().toISOString();

export function createDexieStore(name = 'progress'): ProgressStore {
  const db = new ProgressDb(name);

  return {
    lessons: () => db.lessons.toArray(),
    async completeLesson(lessonId) {
      // Keep the first completion date when a lesson is repeated.
      await db.transaction('rw', db.lessons, async () => {
        if (!(await db.lessons.get(lessonId))) {
          await db.lessons.add({ lessonId, completedAt: now() });
        }
      });
    },
    async recordAnswer(answer) {
      await db.answers.add({ ...answer, id: crypto.randomUUID(), answeredAt: now() });
    },
    tasks: () => db.tasks.toArray(),
    async setTask(taskId, done) {
      if (done) await db.tasks.put({ taskId, doneAt: now() });
      else await db.tasks.delete(taskId);
    },
    workouts: () => db.workouts.orderBy('loggedAt').reverse().toArray(),
    async saveWorkout(workout) {
      await db.workouts.put(workout);
    },
    deleteWorkout: (id) => db.workouts.delete(id),
    exportAll: () =>
      db.transaction('r', db.lessons, db.answers, db.tasks, db.workouts, async () => ({
        lessons: await db.lessons.toArray(),
        answers: await db.answers.toArray(),
        tasks: await db.tasks.toArray(),
        workouts: await db.workouts.toArray(),
      })),
    async replaceAll(data: ProgressData) {
      await db.transaction('rw', db.lessons, db.answers, db.tasks, db.workouts, async () => {
        await Promise.all([
          db.lessons.clear(),
          db.answers.clear(),
          db.tasks.clear(),
          db.workouts.clear(),
        ]);
        await db.lessons.bulkAdd(data.lessons);
        await db.answers.bulkAdd(data.answers);
        await db.tasks.bulkAdd(data.tasks);
        await db.workouts.bulkAdd(data.workouts);
      });
    },
    lastBackup: async () => (await db.meta.get('lastBackup'))?.value ?? null,
    async markBackup() {
      await db.meta.put({ key: 'lastBackup', value: now() });
    },
  };
}
