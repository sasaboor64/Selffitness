import { describe, expect, it } from 'vitest';
import { proteinTarget } from '../../src/lib/protein';

describe('proteinTarget', () => {
  it.each([
    [60, 85, 120],
    [70, 100, 140],
    [82.5, 115, 165],
  ])('%s kg gives %s to %s g', (weight, low, high) => {
    expect(proteinTarget(weight)).toEqual({ low, high });
  });

  it.each([NaN, 0, 34, 251])('refuses %s', (weight) => {
    expect(proteinTarget(weight)).toBeNull();
  });
});
