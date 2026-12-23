/** Daily protein for people who train, in grams per kilogram of body weight. */
const LOW = 1.4;
const HIGH = 2.0;

export interface ProteinTarget {
  low: number;
  high: number;
}

/** Daily range in grams, rounded to the nearest 5 because food is never exact. */
export function proteinTarget(weightKg: number): ProteinTarget | null {
  if (!Number.isFinite(weightKg) || weightKg < 35 || weightKg > 250) return null;
  const round = (grams: number) => Math.round(grams / 5) * 5;
  return { low: round(weightKg * LOW), high: round(weightKg * HIGH) };
}
