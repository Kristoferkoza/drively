import { renderHook } from '@testing-library/react-native';
import { useColorScheme } from 'nativewind';

import { useElevation } from './elevation';

jest.mock('nativewind', () => ({ useColorScheme: jest.fn() }));
const mockScheme = (scheme: 'light' | 'dark') =>
    (useColorScheme as jest.Mock).mockReturnValue({ colorScheme: scheme });

describe('useElevation', () => {
    it('lifts with a shadow in light', () => {
        mockScheme('light');
        const { result } = renderHook(() => useElevation('raised'));
        expect(result.current.boxShadow).toContain('px');
    });

    it('lifts with a lighter surface in dark, not a shadow', () => {
        // Black on near-black is invisible, so dark needs the other mechanism.
        mockScheme('dark');
        const { result } = renderHook(() => useElevation('raised'));
        expect(result.current.boxShadow).toBeUndefined();
        expect(result.current.backgroundColor).toBeDefined();
    });

    it('costs nothing when flat', () => {
        mockScheme('light');
        const { result } = renderHook(() => useElevation('flat'));
        expect(result.current).toEqual({});
    });
});
