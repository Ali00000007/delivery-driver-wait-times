import { beforeEach, describe, expect, it, jest } from '@jest/globals';
let mockLocation: { coords: { latitude: number; longitude: number } } | null = null;
const mockFetchRestaurantsFromOverpass = jest.fn() as jest.MockedFunction<
  (...args: any[]) => Promise<Array<{ id: number; name: string; latitude: number; longitude: number }>>
>;
const mockFetchRestaurantStats = jest.fn() as jest.MockedFunction<
  (...args: any[]) => Promise<Record<number, { waitingCount: number; avgWaitMinutes: number }>>
>;

jest.mock('@/provider/locationProvider', () => ({
  useLocation: () => ({ location: mockLocation }),
}));

jest.mock('@/lib/services/restaurantService', () => ({
  fetchRestaurantsFromOverpass: (...args: any[]) => mockFetchRestaurantsFromOverpass(...args),
  fetchRestaurantStats: (...args: any[]) => mockFetchRestaurantStats(...args),
}));

let mockNotifyCheckIn: () => void = () => {};
const mockUpdatesEnabled = jest.fn();

jest.mock('@/hooks/useCheckInUpdates', () => ({
  useCheckInUpdates: (onUpdate: () => void, enabled: boolean) => {
    mockNotifyCheckIn = onUpdate;
    mockUpdatesEnabled(enabled);
  },
}));

import { RestaurantsProvider, useRestaurants } from '@/hooks/useRestaurants';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';

describe('useRestaurants', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockLocation = null;
  });

  it('loads restaurants, exposes stats, and respects the location threshold', async () => {
    mockLocation = { coords: { latitude: 51.5, longitude: -0.12 } };
    mockFetchRestaurantsFromOverpass.mockResolvedValue([
      { id: 1, name: 'Test Cafe', latitude: 51.5, longitude: -0.12 },
    ]);
    mockFetchRestaurantStats.mockResolvedValue({
      1: { waitingCount: 4, avgWaitMinutes: 17 },
    });

    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <RestaurantsProvider>{children}</RestaurantsProvider>
    );

    const { result, rerender } = await renderHook(() => useRestaurants(), { wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(mockFetchRestaurantsFromOverpass).toHaveBeenCalledWith(51.5, -0.12);
    expect(result.current.restaurantIds).toEqual([1]);
    expect(result.current.restaurantStats[1]).toEqual({
      waitingCount: 4,
      avgWaitMinutes: 17,
    });

    mockLocation = { coords: { latitude: 51.5001, longitude: -0.1201 } };
    await rerender(undefined as never);

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(mockFetchRestaurantsFromOverpass).toHaveBeenCalledTimes(1);

    await act(async () => {
      await result.current.retry();
    });
    expect(mockFetchRestaurantsFromOverpass).toHaveBeenCalledTimes(2);
  });

  it('refreshes driver counts when another driver checks in, and keeps them if a refresh fails', async () => {
    mockLocation = { coords: { latitude: 51.5, longitude: -0.12 } };
    mockFetchRestaurantsFromOverpass.mockResolvedValue([
      { id: 1, name: 'Test Cafe', latitude: 51.5, longitude: -0.12 },
    ]);
    mockFetchRestaurantStats.mockResolvedValueOnce({ 1: { waitingCount: 0, avgWaitMinutes: 30 } });

    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <RestaurantsProvider>{children}</RestaurantsProvider>
    );
    const { result } = await renderHook(() => useRestaurants(), { wrapper });

    await waitFor(() => expect(result.current.restaurantStats[1]?.waitingCount).toBe(0));
    expect(mockUpdatesEnabled).toHaveBeenLastCalledWith(true);

    mockFetchRestaurantStats.mockResolvedValueOnce({ 1: { waitingCount: 1, avgWaitMinutes: 30 } });
    await act(async () => mockNotifyCheckIn());
    expect(result.current.restaurantStats[1].waitingCount).toBe(1);

    mockFetchRestaurantStats.mockResolvedValueOnce({});
    await act(async () => mockNotifyCheckIn());
    expect(result.current.restaurantStats[1].waitingCount).toBe(1);
  });

  it('surfaces fetch errors', async () => {
    mockLocation = { coords: { latitude: 51.5, longitude: -0.12 } };
    mockFetchRestaurantsFromOverpass.mockRejectedValueOnce(new Error('network down'));

    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <RestaurantsProvider>{children}</RestaurantsProvider>
    );

    const { result } = await renderHook(() => useRestaurants(), { wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe('network down');
  });

  it('updates stats directly and skips retry when location is missing', async () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <RestaurantsProvider>{children}</RestaurantsProvider>
    );

    const { result } = await renderHook(() => useRestaurants(), { wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      result.current.setRestaurantStats({
        99: { waitingCount: 11, avgWaitMinutes: 22 },
      });
    });

    expect(result.current.restaurantStats[99]).toEqual({
      waitingCount: 11,
      avgWaitMinutes: 22,
    });

    await act(async () => {
      await result.current.retry();
    });
    expect(mockFetchRestaurantsFromOverpass).toHaveBeenCalledTimes(0);
  });
});