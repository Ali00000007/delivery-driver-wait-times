import { describe, expect, it } from '@jest/globals';
import { renderHook } from '@testing-library/react-native';
import { useColorScheme } from '../useColorScheme';

describe('useColorScheme re-export', () => {
  it('can be called from a hook context', async () => {
    const { result } = await renderHook(() => useColorScheme());

    expect(result.current === null || result.current === 'light' || result.current === 'dark').toBe(true);
  });
});