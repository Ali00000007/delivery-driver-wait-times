import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';

const mockSignOut = jest.fn() as jest.MockedFunction<() => Promise<{ error: null }>>;
const mockReplace = jest.fn();

jest.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      signOut: () => mockSignOut(),
    },
  },
}));

jest.mock('expo-router', () => ({
  useRouter: () => ({
    replace: mockReplace,
  }),
}));

jest.mock('expo-router/drawer', () => ({
  Drawer: ({ drawerContent }: { drawerContent: (props: any) => React.ReactNode }) =>
    drawerContent({}),
}));

jest.mock('@react-navigation/drawer', () => ({
  DrawerContentScrollView: ({ children }: { children: React.ReactNode }) => {
    const { View } = require('react-native');

    return <View>{children}</View>;
  },
  DrawerItemList: () => null,
  DrawerItem: ({ label, onPress }: { label: string; onPress: () => void }) => {
    const { Pressable, Text } = require('react-native');

    return (
      <Pressable onPress={onPress} accessibilityRole="button">
        <Text>{label}</Text>
      </Pressable>
    );
  },
}));

import DrawerLayout from '@/app/(user)/drawer';

describe('Drawer sign out', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSignOut.mockResolvedValue({ error: null });
  });

  it('signs out and redirects to the auth screen', async () => {
    const { getByText } = render(<DrawerLayout />);

    fireEvent.press(getByText('Sign Out'));

    await waitFor(() => {
      expect(mockSignOut).toHaveBeenCalled();
    });

    expect(mockReplace).toHaveBeenCalledWith('/(auth)/sign-in');
  });
});