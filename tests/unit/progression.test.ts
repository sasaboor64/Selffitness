import { describe, expect, it } from 'vitest';
import { nextStep } from '../../src/lib/progression';

const set = (weightKg: number, reps: number, repsLeft: number | null = 2) => ({ weightKg, reps, repsLeft });

describe('nextStep', () => {
  it.each([
    ['every set at the top with reps to spare', [set(20, 12), set(20, 12)], 'add-weight'],
    ['reps left not recorded', [set(20, 12, null), set(20, 13, null)], 'add-weight'],
    ['one set still inside the range', [set(20, 12), set(20, 11)], 'add-reps'],
    ['top of the range but nothing left', [set(20, 12), set(20, 12, 0)], 'add-reps'],
    ['a set below the range', [set(20, 12), set(20, 7)], 'reduce-weight'],
    ['bodyweight at the top', [set(0, 12), set(0, 15)], 'harder-version'],
    ['bodyweight below the range', [set(0, 9), set(0, 6)], 'easier-version'],
  ])('%s', (_name, sets, expected) => {
    expect(nextStep(sets)).toBe(expected);
  });

  it('has nothing to say without sets', () => {
    expect(nextStep([])).toBeNull();
  });
});
