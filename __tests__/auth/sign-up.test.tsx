import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';
import { Alert, TextInput } from 'react-native';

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
  Link: ({ children }: { children: React.ReactNode }) => children,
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
    const { getByText, getByPlaceholderText, UNSAFE_getAllByType } = render(<SignUpScreen />);

    fireEvent.changeText(getByPlaceholderText('jon@gmail.com'), 'alighezal773@gmail.com');
    fireEvent.changeText(UNSAFE_getAllByType(TextInput)[1], 'test-password');
    fireEvent.press(getByText('Create account'));

    await waitFor(() => {
      expect(mockSignUp).toHaveBeenCalledWith({
        email: 'alighezal773@gmail.com',
        password: 'test-password',
      });
    });

    expect(alertSpy).not.toHaveBeenCalled();
    alertSpy.mockRestore();
  });

  it('shows an error message when sign up fails', async () => {
    mockSignUp.mockResolvedValueOnce({ error: { message: 'Email already registered' } });
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(jest.fn());
    const { getByText, getByPlaceholderText, UNSAFE_getAllByType } = render(<SignUpScreen />);

    fireEvent.changeText(getByPlaceholderText('jon@gmail.com'), 'alighezal773@gmail.com');
    fireEvent.changeText(UNSAFE_getAllByType(TextInput)[1], 'test-password');
    fireEvent.press(getByText('Create account'));

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith('Email already registered');
    });

    alertSpy.mockRestore();
  });
});