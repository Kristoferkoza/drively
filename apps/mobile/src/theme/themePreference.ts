import * as SecureStore from 'expo-secure-store';

import { BRAND_SLUG } from '@/lib/brand';

// The user's explicit theme choice. 'system' defers to the OS (the default);
// 'light'/'dark' pin the app regardless of the OS setting.
export type ThemePreference = 'light' | 'dark' | 'system';

const KEY = `${BRAND_SLUG}_theme`;

// Synchronous read (expo-secure-store getItem, SDK 52+) so ThemeProvider can
// apply a pinned choice before first paint instead of flashing the OS scheme.
export function getStoredThemePreference(): ThemePreference {
    const value = SecureStore.getItem(KEY);
    return value === 'light' || value === 'dark' || value === 'system'
        ? value
        : 'system';
}

export function storeThemePreference(preference: ThemePreference): void {
    SecureStore.setItem(KEY, preference);
}
