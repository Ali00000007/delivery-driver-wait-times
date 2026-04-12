import { beforeEach, describe, expect, it, jest } from '@jest/globals';
jest.mock('@/lib/api', () => ({
  getServerBaseUrl: () => 'http://test-server',
}));

jest.mock('@/lib/supabase', () => ({
  supabase: {
    from: jest.fn(),
  },
}));

import {
    checkOut,
    createCheckIn,
    fetchRestaurantDetailAnalytics,
    fetchRestaurantStats,
    fetchRestaurantsFromOverpass,
} from '@/lib/services/restaurantService';
import { supabase } from '@/lib/supabase';

const mockedSupabase = supabase as unknown as { from: jest.Mock<(table: string) => any> };

const createQueryBuilder = (responses: {
  in?: unknown;
  maybeSingle?: unknown;
  single?: unknown;
  limit?: unknown;
} = {}) => {
  const builder: any = {};

  builder.select = jest.fn(() => builder);
  builder.eq = jest.fn(() => builder);
  builder.not = jest.fn(() => builder);
  builder.order = jest.fn(() => builder);
  builder.insert = jest.fn(() => builder);
  builder.update = jest.fn(() => builder);
  builder.is = jest.fn(() => builder);
  builder.in = jest.fn(() => responses.in ?? builder);
  builder.maybeSingle = jest.fn(() => responses.maybeSingle ?? builder);
  builder.single = jest.fn(() => responses.single ?? builder);
  builder.limit = jest.fn(() => responses.limit ?? builder);

  return builder;
};

describe('restaurantService', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    mockedSupabase.from.mockReset();
  });

  it('fetches and parses restaurants from the overpass server', async () => {
    const fetchMock = jest.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        elements: [
          {
            id: 1,
            tags: { name: 'Test Cafe', cuisine: 'cafe' },
            lat: 51.5,
            lon: -0.12,
          },
          {
            id: 2,
            tags: { name: 'Way Restaurant' },
            bounds: {
              minlat: 51.49,
              maxlat: 51.51,
              minlon: -0.13,
              maxlon: -0.11,
            },
            geometry: [{ lat: 51.5, lon: -0.12 }],
          },
          {
            id: 3,
            tags: { name: 'Relation Restaurant' },
            geometry: [{ lat: 51.52, lon: -0.14 }],
          },
        ],
      }),
    } as Response);

    const restaurants = await fetchRestaurantsFromOverpass(51.5, -0.12);

    expect(fetchMock).toHaveBeenCalledWith(
      'http://test-server/overpass',
      expect.objectContaining({ method: 'POST' })
    );
    expect(restaurants).toEqual([
      {
        id: 1,
        name: 'Test Cafe',
        latitude: 51.5,
        longitude: -0.12,
        cuisine: 'cafe',
        tags: { name: 'Test Cafe', cuisine: 'cafe' },
      },
      {
        id: 2,
        name: 'Way Restaurant',
        latitude: 51.5,
        longitude: -0.12,
        cuisine: undefined,
        tags: { name: 'Way Restaurant' },
      },
      {
        id: 3,
        name: 'Relation Restaurant',
        latitude: 51.52,
        longitude: -0.14,
        cuisine: undefined,
        tags: { name: 'Relation Restaurant' },
      },
    ]);
  });

  it('throws when the overpass server responds with an error', async () => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 503,
    } as Response);

    await expect(fetchRestaurantsFromOverpass(51.5, -0.12)).rejects.toThrow('Server error: 503');
  });

  it('returns empty stats when no restaurant ids are provided', async () => {
    await expect(fetchRestaurantStats([])).resolves.toEqual({});
  });

  it('maps restaurant stats even when some rows are missing', async () => {
    const query = createQueryBuilder({
      in: { data: [{ restaurant_id: 1, waiting_count: 8 }], error: null },
    });

    mockedSupabase.from.mockImplementation((table: string) => {
      if (table === 'restaurant_waiting_stats') {
        return query;
      }

      return createQueryBuilder({
        in: { data: [], error: null },
      });
    });

    const stats = await fetchRestaurantStats([1, 2]);

    expect(stats).toEqual({
      1: { waitingCount: 8, avgWaitMinutes: 0 },
      2: { waitingCount: 0, avgWaitMinutes: 0 },
    });
  });

  it('returns empty stats when Supabase queries fail', async () => {
    const restaurantIds = [1, 2];
    const failingQuery = createQueryBuilder();
    failingQuery.in.mockImplementation(() => {
      throw new Error('database down');
    });
    mockedSupabase.from.mockReturnValue(failingQuery);

    await expect(fetchRestaurantStats(restaurantIds)).resolves.toEqual({});
  });

  it('creates and closes check-ins', async () => {
    const createQuery = createQueryBuilder({
      single: { data: { id: 'checkin-1' }, error: null },
    });

    mockedSupabase.from.mockReturnValue(createQuery);

    const checkIn = await createCheckIn('driver-1', {
      id: 10,
      name: 'Noodle House',
      latitude: 51.5,
      longitude: -0.12,
    });

    expect(checkIn).toEqual({ id: 'checkin-1' });

    await expect(checkOut('checkin-1')).resolves.toBeUndefined();
    expect(createQuery.update).toHaveBeenCalledWith(
      expect.objectContaining({
        check_out_time: expect.any(String),
        status: 'completed',
      })
    );
  });

  it('calculates restaurant analytics from historical check-ins', async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 3, 9, 14, 0, 0));

    const analyticsQuery = createQueryBuilder({
      maybeSingle: { data: { waiting_count: 3 }, error: null },
      limit: {
        data: [
          {
            check_in_time: new Date(2026, 3, 2, 14, 0, 0).toISOString(),
            check_out_time: new Date(2026, 3, 2, 14, 20, 0).toISOString(),
          },
          {
            check_in_time: new Date(2026, 3, 9, 14, 0, 0).toISOString(),
            check_out_time: new Date(2026, 3, 9, 14, 40, 0).toISOString(),
          },
        ],
        error: null,
      },
    });
    mockedSupabase.from.mockReturnValue(analyticsQuery);

    const analytics = await fetchRestaurantDetailAnalytics(99);

    expect(analytics.waitingCount).toBe(3);
    expect(analytics.hourlyWaitByHour[14].avgWaitMinutes).toBe(30);
    expect(analytics.currentHourHistoricalAverage).toBe(20);
    expect(analytics.currentHourHistoricalBasis).toBe('sameWeekday');
    expect(analytics.currentHourSampleSize).toBe(1);

    jest.useRealTimers();
  });

  it('falls back to same-hour and overall historical averages', async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 3, 9, 14, 0, 0));

    const sameHourQuery = createQueryBuilder({
      maybeSingle: { data: { waiting_count: 0 }, error: null },
      limit: {
        data: [
          {
            check_in_time: new Date(2026, 3, 8, 14, 0, 0).toISOString(),
            check_out_time: new Date(2026, 3, 8, 14, 30, 0).toISOString(),
          },
        ],
        error: null,
      },
    });

    mockedSupabase.from.mockImplementation((table: string) => {
      if (table === 'restaurant_waiting_stats') {
        return createQueryBuilder({
          maybeSingle: { data: { waiting_count: 0 }, error: null },
        });
      }

      if (table === 'restaurant_avg_wait_times') {
        return createQueryBuilder({
          maybeSingle: { data: { avg_wait_minutes: 44 }, error: null },
        });
      }

      return sameHourQuery;
    });

    const sameHourAnalytics = await fetchRestaurantDetailAnalytics(100);
    expect(sameHourAnalytics.currentHourHistoricalBasis).toBe('sameHourAnyDay');
    expect(sameHourAnalytics.currentHourHistoricalAverage).toBe(30);

    mockedSupabase.from.mockImplementation((table: string) => {
      if (table === 'restaurant_waiting_stats') {
        return createQueryBuilder({
          maybeSingle: { data: { waiting_count: 0 }, error: null },
        });
      }

      if (table === 'restaurant_avg_wait_times') {
        return createQueryBuilder({
          maybeSingle: { data: { avg_wait_minutes: 25 }, error: null },
        });
      }

      return createQueryBuilder({
        limit: {
          data: [
            {
              check_in_time: new Date(2026, 3, 8, 10, 0, 0).toISOString(),
              check_out_time: new Date(2026, 3, 8, 10, 25, 0).toISOString(),
            },
          ],
          error: null,
        },
      });
    });

    const overallAnalytics = await fetchRestaurantDetailAnalytics(101);
    expect(overallAnalytics.currentHourHistoricalBasis).toBe('overallRestaurant');
    expect(overallAnalytics.currentHourHistoricalAverage).toBe(25);

    jest.useRealTimers();
  });

  it('returns empty analytics when the check-in query errors', async () => {
    const errorQuery = createQueryBuilder({
      maybeSingle: { data: { waiting_count: 1 }, error: null },
      limit: {
        data: null,
        error: new Error('analytics failed'),
      },
    });
    mockedSupabase.from.mockReturnValue(errorQuery);

    const analytics = await fetchRestaurantDetailAnalytics(102);
    expect(analytics.waitingCount).toBe(0);
    expect(analytics.currentHourHistoricalBasis).toBe('none');
  });

  it('throws when creating a check-in fails', async () => {
    const failingQuery = createQueryBuilder({
      single: { data: null, error: new Error('insert failed') },
    });
    mockedSupabase.from.mockReturnValue(failingQuery);

    await expect(
      createCheckIn('driver-1', {
        id: 10,
        name: 'Noodle House',
        latitude: 51.5,
        longitude: -0.12,
      })
    ).rejects.toThrow('insert failed');
  });

  it('throws when checking out fails', async () => {
    const failingQuery = createQueryBuilder({
      single: { data: { id: 'checkin-1' }, error: null },
    });
    failingQuery.update = jest.fn(() => ({
      eq: jest.fn(() => ({ error: new Error('update failed') })),
    }));

    mockedSupabase.from.mockReturnValue(failingQuery);

    await expect(checkOut('checkin-1')).rejects.toThrow('update failed');
  });
});