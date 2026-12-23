import type { WorkoutSet } from './progress/types';

export interface RepRange {
  min: number;
  max: number;
}

export const beginnerRange: RepRange = { min: 8, max: 12 };

export type NextStep = 'add-weight' | 'add-reps' | 'reduce-weight' | 'harder-version' | 'easier-version';

/** The three rules taught in the "Progress from your log" lesson. */
export function nextStep(sets: WorkoutSet[], range: RepRange = beginnerRange): NextStep | null {
  if (sets.length === 0) return null;
  const bodyweight = sets.every((set) => set.weightKg === 0);

  if (sets.some((set) => set.reps < range.min)) {
    return bodyweight ? 'easier-version' : 'reduce-weight';
  }
  const atTop = sets.every((set) => set.reps >= range.max);
  const repsToSpare = sets.every((set) => set.repsLeft === null || set.repsLeft >= 1);
  if (atTop && repsToSpare) return bodyweight ? 'harder-version' : 'add-weight';
  return 'add-reps';
}

export const nextStepAdvice: Record<NextStep, string> = {
  'add-weight': 'Every set reached 12. Add the smallest weight you can and aim for at least 8.',
  'add-reps': 'Keep the same weight and try for one more rep.',
  'reduce-weight': 'A set fell below 8. Go down a step and build your reps again.',
  'harder-version': 'Every set reached 12. Try a harder version, or lower more slowly.',
  'easier-version': 'A set fell below 8. Try an easier version and build your reps again.',
};
