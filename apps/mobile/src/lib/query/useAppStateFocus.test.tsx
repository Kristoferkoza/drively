import { AppState, type AppStateStatus } from 'react-native';

import { focusManager } from '@tanstack/react-query';

import { renderHookWithProviders } from '@/test';

import { useAppStateFocus } from './useAppStateFocus';

describe('useAppStateFocus', () => {
    it('tells React Query when the app leaves and comes back', () => {
        let notify: ((status: AppStateStatus) => void) | undefined;
        const remove = jest.fn();
        jest.spyOn(AppState, 'addEventListener').mockImplementation(
            (_event, handler) => {
                notify = handler as (status: AppStateStatus) => void;
                return { remove } as ReturnType<
                    typeof AppState.addEventListener
                >;
            },
        );

        const view = renderHookWithProviders(() => useAppStateFocus());

        notify?.('background');
        expect(focusManager.isFocused()).toBe(false);

        notify?.('active');
        expect(focusManager.isFocused()).toBe(true);

        view.unmount();
        expect(remove).toHaveBeenCalled();
    });
});
