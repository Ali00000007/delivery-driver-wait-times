import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';
import { Alert } from 'react-native';

const mockSignUp = jest.fn() as jest.MockedFunction<
  (...args: any[]) => Promise<{ error: { message: string } | null }>
>;

jest.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      signUp: (...args: any[]) => mockSignUp(...args),
    },
  },
}));

jest.mock('expo-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => {
    const { Text } = require('react-native');

    return <Text>{children}</Text>;
  },
  Stack: {
    Screen: () => null,
  },
}));

import SignUpScreen from '@/app/(auth)/sign-up';

describe('SignUpScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSignUp.mockResolvedValue({ error: null });
  });

  it('signs up with the provided credentials', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(jest.fn());
    const { getByText, getByPlaceholderText, getByLabelText } = await render(<SignUpScreen />);

    await fireEvent.changeText(getByPlaceholderText('jon@gmail.com'), 'driver@example.com');
    await fireEvent.changeText(getByLabelText('Password'), 'test-password');
    await fireEvent.press(getByText('Create account'));

    await waitFor(() => {
      expect(mockSignUp).toHaveBeenCalledWith({
        email: 'driver@example.com',
        password: 'test-password',
      });
    });

    expect(alertSpy).not.toHaveBeenCalled();
    alertSpy.mockRestore();
  });

  it('shows an error message when sign up fails', async () => {
    mockSignUp.mockResolvedValueOnce({ error: { message: 'Email already registered' } });
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(jest.fn());
    const { getByText, getByPlaceholderText, getByLabelText } = await render(<SignUpScreen />);

    await fireEvent.changeText(getByPlaceholderText('jon@gmail.com'), 'driver@example.com');
    await fireEvent.changeText(getByLabelText('Password'), 'test-password');
    await fireEvent.press(getByText('Create account'));

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith('Email already registered');
    });

    alertSpy.mockRestore();
  });
});