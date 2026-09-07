import * as SecureStore from 'expo-secure-store';

import { BRAND_SLUG } from '@/lib/brand';

// The active mock-exam session id, per license category. Persisted so an
// interrupted exam (app reload, backgrounded) can resume the same server session
// instead of burning another daily free attempt starting over.
// SecureStore keys must be alphanumeric/._- so the category is normalised in.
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
