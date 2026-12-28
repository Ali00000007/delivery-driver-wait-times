import { afterAll, beforeAll, describe, expect, it, jest } from '@jest/globals';

// Uses the real Supabase client, because it throws when two screens share a channel name.
jest.mock('@/lib/supabase', () => {
  const { createClient } = require('@supabase/supabase-js');
  class FakeSocket {
    readyState = 0;
    close() {}
    send() {}
  }
  return {
    supabase: createClient('https://test.supabase.co', 'test-key', {
      auth: { persistSession: false, autoRefreshToken: false },
      realtime: { transport: FakeSocket },
    }),
  };
});

jest.mock('@/lib/services/driverService', () => ({
  getDriverId: async () => 'driver-1',
  loadCurrentCheckIn: async () => null,
}));

jest.mock('@/lib/services/restaurantService', () => ({
  createCheckIn: jest.fn(),
  checkOut: jest.fn(),
}));

import { useDriverCheckIn } from '@/hooks/useDriverCheckIn';
import { supabase } from '@/lib/supabase';
import { renderHook, waitFor } from '@testing-library/react-native';

describe('check-in subscriptions', () => {
  // The client keeps retry timers running in the background, so don't let them outlive the test.
  beforeAll(() => {
    jest.useFakeTimers();
  });
  afterAll(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  it('lets two screens track the same driver at once', async () => {
    const restaurantList = await renderHook(() => useDriverCheckIn());
    await waitFor(() => expect(restaurantList.result.current.driverId).toBe('driver-1'));

    const currentRestaurant = await renderHook(() => useDriverCheckIn());
    await waitFor(() => expect(currentRestaurant.result.current.driverId).toBe('driver-1'));

    expect(supabase.getChannels()).toHaveLength(2);

    await restaurantList.unmount();
    await currentRestaurant.unmount();
  });
});
