import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

import tokens from './tokens.json';

export type MotionSpeed = keyof typeof tokens.motion;

/**
 * Single gate for movement.
 *
 * `DESIGN.md` requires reduced motion to disable animation entirely rather than
 * shorten it, so every duration collapses to 0 instead of being scaled down.
 * Asking here, in one place, is what keeps that promise from being re-litigated
 * screen by screen.
 */
export function useMotion() {
    const [reduced, setReduced] = useState(false);

    useEffect(() => {
        let active = true;

        AccessibilityInfo.isReduceMotionEnabled().then((value) => {
            // The screen can unmount before the OS answers.
            if (active) setReduced(value);
        });

        const subscription = AccessibilityInfo.addEventListener(
            'reduceMotionChanged',
            setReduced,
        );

        return () => {
            active = false;
            subscription.remove();
        };
    }, []);

    return {
        enabled: !reduced,
        duration: (name: MotionSpeed) => (reduced ? 0 : tokens.motion[name]),
    };
}
