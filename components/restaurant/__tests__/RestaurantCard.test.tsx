import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { RestaurantCard } from '../RestaurantCard';

describe('RestaurantCard', () => {
  const restaurant = {
    id: 1,
    name: 'Ramen House',
    latitude: 51.5,
    longitude: -0.12,
    cuisine: 'ramen',
  };

  it('shows actions when selected and toggles the check-in state label', async () => {
    const onPress = jest.fn();
    const onViewDetails = jest.fn();
    const onCheckIn = jest.fn();
    const onCheckOut = jest.fn();

    const { getByText, rerender } = await render(
      <RestaurantCard
        restaurant={restaurant}
        isSelected={true}
        isCheckedIn={false}
        stats={{ waitingCount: 5, avgWaitMinutes: 12 }}
        onPress={onPress}
        onViewDetails={onViewDetails}
        onCheckIn={onCheckIn}
        onCheckOut={onCheckOut}
      />
    );

    expect(getByText('Check In')).toBeTruthy();
    expect(getByText('View Details')).toBeTruthy();

    await fireEvent.press(getByText('Check In'));
    expect(onCheckIn).toHaveBeenCalled();

    await rerender(
      <RestaurantCard
        restaurant={restaurant}
        isSelected={true}
        isCheckedIn={true}
        stats={{ waitingCount: 5, avgWaitMinutes: 12 }}
        onPress={onPress}
        onViewDetails={onViewDetails}
        onCheckIn={onCheckIn}
        onCheckOut={onCheckOut}
      />
    );

    expect(getByText('Check Out')).toBeTruthy();
  });
});