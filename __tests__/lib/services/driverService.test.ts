import { beforeEach, describe, expect, it, jest } from '@jest/globals';
jest.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getUser: jest.fn(),
    },
    from: jest.fn(),
  },
}));

import { getDriverId, loadCurrentCheckIn } from '@/lib/services/driverService';
import { supabase } from '@/lib/supabase';

const mockedSupabase = supabase as unknown as {
  auth: { getUser: jest.Mock<() => Promise<{ data: { user: { id: string } | null } | null; error: unknown }>> };
  from: jest.Mock<(table: string) => any>;
};

const createQueryBuilder = (response: unknown) => {
  const builder: any = {};
  builder.select = jest.fn(() => builder);
  builder.eq = jest.fn(() => builder);
  builder.is = jest.fn(() => builder);
  builder.order = jest.fn(() => builder);
  builder.limit = jest.fn(() => builder);
  builder.single = jest.fn(() => response);
  return builder;
};

describe('driverService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns the driver id for the authenticated user', async () => {
    mockedSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: 'user-1' } },
      error: null,
    });

    const query = createQueryBuilder({ data: { id: 'driver-1' }, error: null });
    mockedSupabase.from.mockReturnValue(query);

    await expect(getDriverId()).resolves.toBe('driver-1');
    expect(mockedSupabase.from).toHaveBeenCalledWith('drivers');
  });

  it('returns null when no user is authenticated', async () => {
    mockedSupabase.auth.getUser.mockResolvedValue({
      data: { user: null },
      error: null,
    });

    await expect(getDriverId()).resolves.toBeNull();
  });

  it('returns null when the driver lookup fails', async () => {
    mockedSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: 'user-1' } },
      error: null,
    });

    mockedSupabase.from.mockReturnValue({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      single: jest.fn<() => Promise<{ data: null; error: Error }>>().mockResolvedValue({
        data: null,
        error: new Error('boom'),
      }),
    });

    await expect(getDriverId()).resolves.toBeNull();
  });

  it('returns null when getting the user throws', async () => {
    mockedSupabase.auth.getUser.mockRejectedValue(new Error('auth boom'));

    await expect(getDriverId()).resolves.toBeNull();
  });

  it('returns null when there is no active check-in', async () => {
    const query = createQueryBuilder({ data: null, error: { code: 'PGRST116' } });
    mockedSupabase.from.mockReturnValue(query);

    await expect(loadCurrentCheckIn('driver-1')).resolves.toBeNull();
  });

  it('returns the active check-in when one exists', async () => {
    const activeCheckIn = {
      id: 'checkin-1',
      driver_id: 'driver-1',
      restaurant_id: 10,
      restaurant_name: 'Noodle House',
      restaurant_lat: 51.5,
      restaurant_lon: -0.12,
      check_in_time: '2026-04-09T10:00:00.000Z',
      status: 'waiting',
    };

    const query = createQueryBuilder({ data: activeCheckIn, error: null });
    mockedSupabase.from.mockReturnValue(query);

    await expect(loadCurrentCheckIn('driver-1')).resolves.toEqual(activeCheckIn);
  });

  it('returns null when loading the active check-in throws', async () => {
    const query = createQueryBuilder({ data: null, error: null });
    query.single.mockRejectedValue(new Error('load failed'));
    mockedSupabase.from.mockReturnValue(query);

    await expect(loadCurrentCheckIn('driver-1')).rejects.toThrow('load failed');
  });
});