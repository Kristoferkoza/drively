import {
    type WorkPermissionKey,
    type WorkPermissions,
} from '@/lib/permissions/workPermissions';

import { type PermissionGroup } from './api';

export type PairLevel = 'none' | 'view' | 'manage';

export const held = (permissions: WorkPermissions, key: string) =>
    permissions[key as WorkPermissionKey] === true;

export const levelOf = (
    permissions: WorkPermissions,
    viewKey: string,
    manageKey: string,
): PairLevel => {
    if (held(permissions, manageKey)) return 'manage';
    if (held(permissions, viewKey)) return 'view';
    return 'none';
};

/** Managing implies viewing, so the pair is one decision, as on the backend. */
export const applyLevel = (
    permissions: WorkPermissions,
    viewKey: string,
    manageKey: string,
    level: PairLevel,
): WorkPermissions => ({
    ...permissions,
    [viewKey]: level !== 'none',
    [manageKey]: level === 'manage',
});

export const sizeOf = (group: PermissionGroup) =>
    group.pairs.length + group.flags.length;

export const grantedIn = (
    permissions: WorkPermissions,
    group: PermissionGroup,
) =>
    group.pairs.filter(
        (pair) => levelOf(permissions, pair.viewKey, pair.manageKey) !== 'none',
    ).length + group.flags.filter((flag) => held(permissions, flag.key)).length;
