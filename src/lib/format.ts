import type { WorkoutSet } from './progress/types';

/** Today's date where the user is, as YYYY-MM-DD. */
export function localDay(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function showDay(day: string): string {
  return new Date(`${day}T12:00`).toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

export function showSet({ weightKg, reps }: WorkoutSet): string {
  const load = weightKg === 0 ? 'Bodyweight' : `${weightKg} kg`;
  return `${load} × ${reps}`;
}

export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}
