import { useEffect } from 'react';
import { AppState, Platform, type AppStateStatus } from 'react-native';

import { focusManager } from '@tanstack/react-query';

// React Query refetches what went stale when the window regains focus, and a
// native app has no window: without this, coming back after an hour shows the
// list from an hour ago. Called once, in the root layout.
export function useAppStateFocus(): void {
    useEffect(() => {
        if (Platform.OS === 'web') return;

        const subscription = AppState.addEventListener(
            'change',
            (status: AppStateStatus) => {
                focusManager.setFocused(status === 'active');
            },
        );

        return () => subscription.remove();
    }, []);
}
