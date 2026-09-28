import * as SecureStore from 'expo-secure-store';

import { BRAND_SLUG } from '@/lib/brand';

// The active session id per category, persisted so an interrupted exam resumes the
// same server session instead of burning another daily free attempt. SecureStore
// keys must be alphanumeric, so the category is normalised in.
const keyFor = (licenseCategory: string) =>
    `${BRAND_SLUG}_exam_${licenseCategory.replace(/[^A-Za-z0-9._-]/g, '')}`;

export function getStoredExamSessionId(licenseCategory: string): string | null {
    const value = SecureStore.getItem(keyFor(licenseCategory));
    return value ? value : null;
}

export function storeExamSessionId(
    licenseCategory: string,
    sessionId: string,
): void {
    SecureStore.setItem(keyFor(licenseCategory), sessionId);
}

export function clearStoredExamSession(licenseCategory: string): void {
    // setItem('') rather than the async delete so callers stay synchronous;
    // getStoredExamSessionId treats empty as absent.
    SecureStore.setItem(keyFor(licenseCategory), '');
}

const ACCELERATED_KEY = `${BRAND_SLUG}_accelerated_exam`;

export function getAcceleratedExamPreference(): boolean {
    return SecureStore.getItem(ACCELERATED_KEY) === '1';
}

export function storeAcceleratedExamPreference(enabled: boolean): void {
    SecureStore.setItem(ACCELERATED_KEY, enabled ? '1' : '');
}
