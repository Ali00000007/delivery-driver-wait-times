import { beforeEach, describe, expect, it, jest } from '@jest/globals';
const mockGetDriverId = jest.fn();
const mockLoadCurrentCheckIn = jest.fn();
const mockCreateCheckIn = jest.fn() as jest.MockedFunction<(...args: any[]) => Promise<unknown>>;
const mockCheckOut = jest.fn() as jest.MockedFunction<(...args: any[]) => Promise<void>>;

jest.mock('@/lib/services/driverService', () => ({
  getDriverId: (...args: unknown[]) => mockGetDriverId(...args),
  loadCurrentCheckIn: (...args: unknown[]) => mockLoadCurrentCheckIn(...args),
}));

jest.mock('@/lib/services/restaurantService', () => ({
  createCheckIn: (...args: any[]) => mockCreateCheckIn(...args),
  checkOut: (...args: any[]) => mockCheckOut(...args),
}));

jest.mock('@/lib/supabase', () => ({
  supabase: {
    channel: jest.fn(() => ({
      on: jest.fn().mockReturnThis(),
      subscribe: jest.fn().mockReturnValue({}),
    })),
    removeChannel: jest.fn(),
  },
}));

import { useDriverCheckIn } from '@/hooks/useDriverCheckIn';
import { act, renderHook, waitFor } from '@testing-library/react-native';

describe('useDriverCheckIn', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetDriverId.mockImplementation(() => 'driver-1' as never);
    mockLoadCurrentCheckIn.mockImplementation(() => null as never);
  });

  it('loads the driver and updates check-in state', async () => {
    const currentCheckIn = {
      id: 'checkin-1',
      driver_id: 'driver-1',
      restaurant_id: 10,
      restaurant_name: 'Noodle House',
      restaurant_lat: 51.5,
      restaurant_lon: -0.12,
      check_in_time: '2026-04-09T10:00:00.000Z',
      status: 'waiting' as const,
    };

    mockCreateCheckIn.mockResolvedValue(currentCheckIn);
    mockCheckOut.mockResolvedValue(undefined);

    const { result } = await renderHook(() => useDriverCheckIn());

    await waitFor(() => expect(mockGetDriverId).toHaveBeenCalled());
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(result.current.driverId).toBe('driver-1');

    await act(async () => {
      await result.current.checkIn({
        id: 10,
        name: 'Noodle House',
        latitude: 51.5,
        longitude: -0.12,
      });
    });

    expect(result.current.currentCheckIn).toEqual(currentCheckIn);
    expect(mockCreateCheckIn).toHaveBeenCalledWith(
      'driver-1',
      expect.objectContaining({ id: 10, name: 'Noodle House' })
    );

    await act(async () => {
      await result.current.checkOut();
    });

    expect(result.current.currentCheckIn).toBeNull();
    expect(mockCheckOut).toHaveBeenCalledWith('checkin-1');
  });

  it('throws when the driver profile is missing', async () => {
    mockGetDriverId.mockImplementationOnce(() => null as never);

    const { result } = await renderHook(() => useDriverCheckIn());

    await waitFor(() => expect(mockGetDriverId).toHaveBeenCalled());
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(result.current.driverId).toBeNull();

    await expect(
      result.current.checkIn({
        id: 10,
        name: 'Noodle House',
        latitude: 51.5,
        longitude: -0.12,
      })
    ).rejects.toThrow('Driver profile not found');
  });

  it('returns early from checkOut when nothing is active and refreshes check-ins on demand', async () => {
    mockGetDriverId.mockImplementationOnce(() => 'driver-1' as never);
    mockLoadCurrentCheckIn.mockImplementationOnce(() => null as never);
    mockLoadCurrentCheckIn.mockImplementationOnce(() => ({
      id: 'checkin-2',
      driver_id: 'driver-1',
      restaurant_id: 20,
      restaurant_name: 'Sushi Spot',
      restaurant_lat: 51.6,
      restaurant_lon: -0.13,
      check_in_time: '2026-04-09T11:00:00.000Z',
      status: 'waiting' as const,
    } as never));

    const { result } = await renderHook(() => useDriverCheckIn());

    await waitFor(() => expect(result.current.driverId).toBe('driver-1'));

    await act(async () => {
      await result.current.checkOut();
    });

    await act(async () => {
      await result.current.refreshCheckIn('driver-1');
    });

    expect(result.current.currentCheckIn?.restaurant_name).toBe('Sushi Spot');
  });
});