import { AccessibilityInfo } from 'react-native';

import { renderHook, waitFor } from '@testing-library/react-native';

import { useMotion } from './motion';

describe('useMotion', () => {
    it('reports the token duration when motion is allowed', async () => {
        jest.spyOn(
            AccessibilityInfo,
            'isReduceMotionEnabled',
        ).mockResolvedValue(false);

        const { result } = renderHook(() => useMotion());

        await waitFor(() => expect(result.current.enabled).toBe(true));
        expect(result.current.duration('base')).toBeGreaterThan(0);
    });

    it('switches motion fully off, not shorter, under reduced motion', async () => {
        // DESIGN.md requires off, not shortened.
        jest.spyOn(
            AccessibilityInfo,
            'isReduceMotionEnabled',
        ).mockResolvedValue(true);

        const { result } = renderHook(() => useMotion());

        await waitFor(() => expect(result.current.enabled).toBe(false));
        expect(result.current.duration('base')).toBe(0);
        expect(result.current.duration('slow')).toBe(0);
    });
});
