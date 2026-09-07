import * as SecureStore from 'expo-secure-store';

import { BRAND_SLUG } from '@/lib/brand';

// Tokens live in the OS keystore (iOS Keychain / Android Keystore), not AsyncStorage.
const ACCESS_KEY = `${BRAND_SLUG}_access`;
const REFRESH_KEY = `${BRAND_SLUG}_refresh`;

export async function getTokens(): Promise<{
    access: string | null;
    refresh: string | null;
}> {
    const [access, refresh] = await Promise.all([
        SecureStore.getItemAsync(ACCESS_KEY),
        SecureStore.getItemAsync(REFRESH_KEY),
    ]);
    return { access, refresh };
}

export async function saveTokens(
    access: string,
    refresh: string,
): Promise<void> {
    await Promise.all([
        SecureStore.setItemAsync(ACCESS_KEY, access),
        SecureStore.setItemAsync(REFRESH_KEY, refresh),
    ]);
}

export async function clearTokens(): Promise<void> {
    await Promise.all([
        SecureStore.deleteItemAsync(ACCESS_KEY),
        SecureStore.deleteItemAsync(REFRESH_KEY),
    ]);
}
