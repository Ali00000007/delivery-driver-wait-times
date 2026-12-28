import Colors from '@/constants/Colors';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { render } from '@testing-library/react-native';
import React from 'react';

const mockUseColorScheme = jest.fn();

jest.mock('@/components/useColorScheme', () => ({
  useColorScheme: () => mockUseColorScheme(),
}));

import { Text, View, useThemeColor } from '../Themed';

describe('Themed helpers', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseColorScheme.mockReturnValue('light');
  });

  it('uses prop colors when provided', async () => {
    expect(useThemeColor({ light: 'pink', dark: 'black' }, 'text')).toBe('pink');
  });

  it('falls back to theme colors and switches with the color scheme', async () => {
    mockUseColorScheme.mockReturnValue('dark');
    expect(useThemeColor({}, 'background')).toBe(Colors.dark.background);
  });

  it('renders themed text and views with the expected colors', async () => {
    const { getByText, getByTestId } = await render(
      <View testID="themed-view">
        <Text testID="themed-text">Hello</Text>
      </View>
    );

    expect(getByText('Hello')).toBeTruthy();
    expect(getByTestId('themed-view')).toHaveStyle({ backgroundColor: Colors.light.background });
    expect(getByTestId('themed-text')).toHaveStyle({ color: Colors.light.text });
  });
});