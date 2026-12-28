import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { CheckInBanner } from '../CheckInBanner';

describe('CheckInBanner', () => {
  it('shows the active check-in and allows check out', async () => {
    const onCheckOut = jest.fn();

    const { getByText } = await render(
      <CheckInBanner
        checkIn={{
          id: 'checkin-1',
          driver_id: 'driver-1',
          restaurant_id: 10,
          restaurant_name: 'Noodle House',
          restaurant_lat: 51.5,
          restaurant_lon: -0.12,
          check_in_time: '2026-04-09T10:00:00.000Z',
          status: 'waiting',
        }}
        onCheckOut={onCheckOut}
      />
    );

    expect(getByText('✓ Checked in at Noodle House')).toBeTruthy();

    await fireEvent.press(getByText('Check Out'));
    expect(onCheckOut).toHaveBeenCalled();
  });
});