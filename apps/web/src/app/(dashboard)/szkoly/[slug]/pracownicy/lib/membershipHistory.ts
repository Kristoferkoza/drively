import {
    PERMISSION_KEYS,
    getPermissionLabel,
    type PermissionKey,
} from '@/lib/work-permissions';
import { safeGet } from '@/utils/safeGet';

const isKnownPermissionKey = (key: string): key is PermissionKey =>
    (PERMISSION_KEYS as string[]).includes(key);

// A historical entry can name a permission key the product has since renamed
// or dropped (the trail outlives the live permission vocabulary), so this
// falls back to the raw key instead of `getPermissionLabel`'s "should never
// happen" throw.
export const formatPermissionKeyLabel = (key: string): string =>
    isKnownPermissionKey(key) ? getPermissionLabel(key) : key;

export interface PermissionsDiff {
    granted: string[];
    revoked: string[];
}

/**
 * Which permission keys flipped between two recorded permission maps
 * (QA-WEB-043). Either side missing a key reads as "not granted", the same
 * way an unset permission reads on a live membership.
 */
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
