import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';
import { Alert, TextInput } from 'react-native';

const mockSignInWithPassword = jest.fn() as jest.MockedFunction<
  (...args: any[]) => Promise<{ error: { message: string } | null }>
>;

jest.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      signInWithPassword: (...args: any[]) => mockSignInWithPassword(...args),
    },
  },
}));

jest.mock('expo-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => children,
  Stack: {
    Screen: () => null,
  },
}));

import SignInScreen from '@/app/(auth)/sign-in';

describe('SignInScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSignInWithPassword.mockResolvedValue({ error: null });
  });

  it('signs in with the provided credentials', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(jest.fn());
    const { getByText, getByPlaceholderText, UNSAFE_getAllByType } = render(<SignInScreen />);

    fireEvent.changeText(getByPlaceholderText('jon@gmail.com'), 'alighezal773@gmail.com');
    fireEvent.changeText(UNSAFE_getAllByType(TextInput)[1], 'test-password');
    fireEvent.press(getByText('Sign in'));

    await waitFor(() => {
      expect(mockSignInWithPassword).toHaveBeenCalledWith({
        email: 'alighezal773@gmail.com',
        password: 'test-password',
      });
    });

    expect(alertSpy).not.toHaveBeenCalled();
    alertSpy.mockRestore();
  });

  it('shows an error message when sign in fails', async () => {
    mockSignInWithPassword.mockResolvedValueOnce({ error: { message: 'Invalid credentials' } });
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(jest.fn());
    const { getByText, getByPlaceholderText, UNSAFE_getAllByType } = render(<SignInScreen />);

    fireEvent.changeText(getByPlaceholderText('jon@gmail.com'), 'alighezal773@gmail.com');
    fireEvent.changeText(UNSAFE_getAllByType(TextInput)[1], 'wrong-password');
    fireEvent.press(getByText('Sign in'));

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith('Invalid credentials');
    });

    alertSpy.mockRestore();
  });
});