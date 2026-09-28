import { useSyncExternalStore } from 'react';

const STORAGE_KEY = 'accelerated-exam';
const listeners = new Set<() => void>();
// Storage can refuse (a locked-down browser); the switch still works for this visit.
let unstoredChoice = false;

const readPreference = () => {
    try {
        return window.localStorage.getItem(STORAGE_KEY) === '1';
    } catch {
        return unstoredChoice;
    }
};

const subscribe = (listener: () => void) => {
    listeners.add(listener);
    window.addEventListener('storage', listener);
    return () => {
        listeners.delete(listener);
        window.removeEventListener('storage', listener);
    };
};

const writePreference = (enabled: boolean) => {
    try {
        window.localStorage.setItem(STORAGE_KEY, enabled ? '1' : '0');
    } catch {
        unstoredChoice = enabled;
    }
    listeners.forEach((listener) => listener());
};

export const useAcceleratedExamPreference = () =>
    [
        useSyncExternalStore(subscribe, readPreference, () => false),
        writePreference,
    ] as const;
