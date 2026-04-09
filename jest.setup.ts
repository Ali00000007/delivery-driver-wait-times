import { jest } from '@jest/globals';
import '@testing-library/jest-native/extend-expect';

process.env.EXPO_PUBLIC_SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://test.supabase.co';
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'test-anon-key';

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(() => Promise.resolve(null)),
  setItemAsync: jest.fn(() => Promise.resolve(undefined)),
  deleteItemAsync: jest.fn(() => Promise.resolve(undefined)),
}));

jest.mock('react-native-maps', () => {
  const React = require('react');
  const { Pressable, View } = require('react-native');

  const MapView = ({ children, ...props }: any) => React.createElement(View, props, children);
  const Marker = ({ children, onPress, title }: any) =>
    React.createElement(Pressable, { accessibilityRole: 'button', accessibilityLabel: title, onPress }, children);

  return {
    __esModule: true,
    default: MapView,
    Marker,
  };
});