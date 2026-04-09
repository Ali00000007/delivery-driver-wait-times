import { calculateWaitMinutes } from '@/lib/utils/waitTime';
import { describe, expect, it } from '@jest/globals';

describe('calculateWaitMinutes', () => {
  it('returns null when the check out time is missing', () => {
    expect(calculateWaitMinutes('2026-04-09T10:00:00.000Z')).toBeNull();
  });

  it('returns the elapsed minutes between check in and check out', () => {
    expect(
      calculateWaitMinutes('2026-04-09T10:00:00.000Z', '2026-04-09T10:27:00.000Z')
    ).toBe(27);
  });

  it('rejects invalid or reversed timestamps', () => {
    expect(calculateWaitMinutes('bad-date', '2026-04-09T10:27:00.000Z')).toBeNull();
    expect(
      calculateWaitMinutes('2026-04-09T10:27:00.000Z', '2026-04-09T10:00:00.000Z')
    ).toBeNull();
  });
});