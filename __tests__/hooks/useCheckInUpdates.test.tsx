import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

let mockHandler: () => void = () => {};
const mockRemoveChannel = jest.fn();

jest.mock('@/lib/supabase', () => ({
  supabase: {
    channel: () => {
      const channel: any = {
        on: (_type: string, _filter: unknown, handler: () => void) => {
          mockHandler = handler;
          return channel;
        },
        subscribe: () => channel,
      };
      return channel;
    },
    removeChannel: (...args: unknown[]) => mockRemoveChannel(...args),
  },
}));

import { useCheckInUpdates } from '@/hooks/useCheckInUpdates';
import { renderHook } from '@testing-library/react-native';

describe('useCheckInUpdates', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockRemoveChannel.mockClear();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('runs on realtime events, polls as a fallback, and cleans up', async () => {
    const onUpdate = jest.fn();
    const { unmount } = await renderHook(() => useCheckInUpdates(onUpdate));

    mockHandler();
    expect(onUpdate).toHaveBeenCalledTimes(1);

    jest.advanceTimersByTime(10000);
    expect(onUpdate).toHaveBeenCalledTimes(2);

    await unmount();
    jest.advanceTimersByTime(30000);
    expect(onUpdate).toHaveBeenCalledTimes(2);
    expect(mockRemoveChannel).toHaveBeenCalledTimes(1);
  });
});
