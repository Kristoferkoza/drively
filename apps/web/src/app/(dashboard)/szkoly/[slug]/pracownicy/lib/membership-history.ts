import {
    PERMISSION_KEYS,
    getPermissionLabel,
    type PermissionKey,
} from '@/lib/work-permissions';
import { safeGet } from '@/utils/safe-get';

const isKnownPermissionKey = (key: string): key is PermissionKey =>
    (PERMISSION_KEYS as string[]).includes(key);

// The trail outlives the live permission vocabulary, so a renamed or dropped key
// falls back to the raw string instead of `getPermissionLabel`'s throw.
export const formatPermissionKeyLabel = (key: string): string =>
    isKnownPermissionKey(key) ? getPermissionLabel(key) : key;

export interface PermissionsDiff {
    granted: string[];
    revoked: string[];
}

/** Either side missing a key reads as not granted, as an unset permission does live. */
export const diffPermissions = (
    before: Record<string, boolean> | null,
    after: Record<string, boolean> | null,
): PermissionsDiff => {
    const from = before ?? {};
    const to = after ?? {};
    const keys = new Set([...Object.keys(from), ...Object.keys(to)]);
    const granted: string[] = [];
    const revoked: string[] = [];
    for (const key of keys) {
        const wasGranted = safeGet(from, key) === true;
        const isGranted = safeGet(to, key) === true;
        if (!wasGranted && isGranted) granted.push(key);
        if (wasGranted && !isGranted) revoked.push(key);
    }
    return { granted, revoked };
};

interface TeachingSnapshot {
    categories: string[];
    instructorRecordNumber: string;
}

const formatCategories = (categories: string[]): string =>
    categories.length > 0 ? categories.join(', ') : 'brak';

/** One line per field that changed, as the trail recorded it before and after. */
export const describeTeachingChange = (
    before: TeachingSnapshot | null,
    after: TeachingSnapshot | null,
): string[] => {
    const from = before ?? { categories: [], instructorRecordNumber: '' };
    const to = after ?? { categories: [], instructorRecordNumber: '' };
    const lines: string[] = [];
    if (formatCategories(from.categories) !== formatCategories(to.categories)) {
        lines.push(
            `Kategorie: ${formatCategories(from.categories)} → ${formatCategories(to.categories)}`,
        );
    }
    if (from.instructorRecordNumber !== to.instructorRecordNumber) {
        lines.push(
            `Numer ewidencyjny: ${from.instructorRecordNumber || 'brak'} → ${to.instructorRecordNumber || 'brak'}`,
        );
    }
    return lines;
};
