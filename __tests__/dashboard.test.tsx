import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { Alert, Linking } from 'react-native';

const mockAnimateToRegion = jest.fn();
let mockLocation: { coords: { latitude: number; longitude: number } } | null = {
  coords: { latitude: 51.5, longitude: -0.12 },
};
let mockRestaurants = [
  { id: 1, name: 'Ramen House', latitude: 51.5, longitude: -0.12 },
  { id: 2, name: 'Burger Barn', latitude: 51.5005, longitude: -0.121 },
];
let mockLoading = false;
let mockError: string | null = null;
const mockRetry = jest.fn();

jest.mock('react-native-maps', () => {
  const React = require('react');
  const { Pressable, View } = require('react-native');

  const MapView = React.forwardRef((props: any, ref: any) => {
    React.useImperativeHandle(ref, () => ({
      animateToRegion: mockAnimateToRegion,
    }));

    return <View {...props}>{props.children}</View>;
  });

  const Marker = ({ children, onPress, title }: any) => (
    <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress}>
      {children}
    </Pressable>
  );

  return {
    __esModule: true,
    default: MapView,
    Marker,
  };
});

jest.mock('@/provider/locationProvider', () => ({
  useLocation: () => ({ location: mockLocation }),
}));

jest.mock('@/hooks/useRestaurants', () => ({
  useRestaurants: () => ({
    restaurants: mockRestaurants,
    loading: mockLoading,
    error: mockError,
    retry: mockRetry,
  }),
}));

import Dashboard from '@/app/(user)/dashboard';

describe('Dashboard', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockLocation = { coords: { latitude: 51.5, longitude: -0.12 } };
    mockRestaurants = [
      { id: 1, name: 'Ramen House', latitude: 51.5, longitude: -0.12 },
      { id: 2, name: 'Burger Barn', latitude: 51.5005, longitude: -0.121 },
    ];
    mockLoading = false;
    mockError = null;
  });

  it('renders nothing until location is available', async () => {
    mockLocation = null;

    const { toJSON } = await render(<Dashboard />);

    expect(toJSON()).not.toBeNull();
    expect(toJSON()).toMatchObject({ props: { style: { flex: 1 } } });
  });

  it('shows loading and error overlays when the restaurant hook is busy or fails', async () => {
    mockLoading = true;
    mockError = 'Server offline';

    const { getByText } = await render(<Dashboard />);

    expect(getByText('Loading restaurants...')).toBeTruthy();
    expect(getByText('Error: Server offline')).toBeTruthy();
  });

  it('re-centers the map and opens the navigation prompt for a pin', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(jest.fn());

    const { getByLabelText, getByText } = await render(<Dashboard />);

    await fireEvent.press(getByText('⊙'));
    expect(mockAnimateToRegion).toHaveBeenCalledWith(
      {
        latitude: 51.5,
        longitude: -0.12,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      },
      500
    );

    await fireEvent.press(getByLabelText('Ramen House'));

    expect(alertSpy).toHaveBeenCalledWith(
      'Ramen House',
      'Do you want to open directions to this restaurant?',
      expect.arrayContaining([
        expect.objectContaining({ text: 'Cancel' }),
        expect.objectContaining({ text: 'Navigate' }),
      ])
    );

    alertSpy.mockRestore();
  });

  it('opens directions when the user confirms navigation', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(jest.fn());
    const canOpenSpy = jest.spyOn(Linking, 'canOpenURL').mockResolvedValue(true);
    const openUrlSpy = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);

    const { getByLabelText } = await render(<Dashboard />);

    await fireEvent.press(getByLabelText('Ramen House'));

    const buttons = alertSpy.mock.calls[0][2] as Array<{ text: string; onPress?: () => unknown }>;
    await buttons[1].onPress?.();

    expect(canOpenSpy).toHaveBeenCalled();
    expect(openUrlSpy).toHaveBeenCalled();

    alertSpy.mockRestore();
    canOpenSpy.mockRestore();
    openUrlSpy.mockRestore();
  });

  it('shows an unavailable alert when maps cannot be opened', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(jest.fn());
    jest.spyOn(Linking, 'canOpenURL').mockResolvedValue(false);
    const openUrlSpy = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);

    const { getByLabelText } = await render(<Dashboard />);

    await fireEvent.press(getByLabelText('Ramen House'));

    const buttons = alertSpy.mock.calls[0][2] as Array<{ text: string; onPress?: () => unknown }>;
    await buttons[1].onPress?.();

    expect(openUrlSpy).not.toHaveBeenCalled();
    expect(alertSpy).toHaveBeenCalledWith(
      'Navigation unavailable',
      'Unable to open directions for Ramen House.'
    );

    alertSpy.mockRestore();
    openUrlSpy.mockRestore();
  });
});