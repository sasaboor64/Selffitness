export interface LessonResult {
  lessonId: string;
  completedAt: string;
}

export interface QuizAnswer {
  id: string;
  questionId: string;
  lessonId: string;
  correct: boolean;
  answeredAt: string;
}

export interface TaskResult {
  taskId: string;
  doneAt: string;
}

export interface WorkoutSet {
  weightKg: number;
  reps: number;
  /** Good reps left at the end of the set. Null when the user did not say. */
  repsLeft: number | null;
}

export interface Workout {
  id: string;
  /** Local calendar day, YYYY-MM-DD. */
  date: string;
  loggedAt: string;
  /** Null when the user typed an exercise that is not in the library. */
  exerciseId: string | null;
  exerciseName: string;
  sets: WorkoutSet[];
}

export interface ProgressData {
  lessons: LessonResult[];
  answers: QuizAnswer[];
  tasks: TaskResult[];
  workouts: Workout[];
}

/**
 * The only way screens read or write progress. A server-backed version can
 * replace the browser one without touching any page.
 */
export interface ProgressStore {
  lessons(): Promise<LessonResult[]>;
  completeLesson(lessonId: string): Promise<void>;
  recordAnswer(answer: Omit<QuizAnswer, 'id' | 'answeredAt'>): Promise<void>;
  tasks(): Promise<TaskResult[]>;
  setTask(taskId: string, done: boolean): Promise<void>;
  /** Newest first. */
  workouts(): Promise<Workout[]>;
  saveWorkout(workout: Workout): Promise<void>;
  deleteWorkout(id: string): Promise<void>;
  exportAll(): Promise<ProgressData>;
  /** Swaps everything on the device for the given data, or changes nothing if it fails. */
  replaceAll(data: ProgressData): Promise<void>;
  lastBackup(): Promise<string | null>;
  markBackup(): Promise<void>;
}
