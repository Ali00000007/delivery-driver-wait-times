import { calculateDistance } from '@/lib/utils/distance';
import { describe, expect, it } from '@jest/globals';

describe('calculateDistance', () => {
  it('returns zero for the same coordinates', () => {
    expect(calculateDistance(51.5, -0.12, 51.5, -0.12)).toBeCloseTo(0, 5);
  });

  it('returns a realistic distance between two cities', () => {
    const distance = calculateDistance(51.5074, -0.1278, 53.4808, -2.2426);

    expect(distance).toBeGreaterThan(250);
    expect(distance).toBeLessThan(275);
  });
});