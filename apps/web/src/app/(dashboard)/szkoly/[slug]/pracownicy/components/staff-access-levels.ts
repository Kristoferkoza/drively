import {
    DATA_SCOPE_LABELS,
    PAIR_LEVEL_LABELS,
    type DataScope,
    type PermissionKey,
    type WorkPermissions,
} from '@/lib/work-permissions';
import { safeGet } from '@/utils/safe-get';

import type { PermissionGroup } from '../lib/types';

/** The single place a catalog key narrows to a permission key; an unknown one reads as false. */
export const held = (permissions: WorkPermissions, key: string) =>
    safeGet(permissions, key as PermissionKey) === true;

type PairLevel = 'none' | 'view' | 'manage';

export const PAIR_LEVELS: { value: PairLevel; label: string }[] = [
    { value: 'none', label: PAIR_LEVEL_LABELS.none },
    { value: 'view', label: PAIR_LEVEL_LABELS.view },
    { value: 'manage', label: PAIR_LEVEL_LABELS.manage },
];

/** Triples, not two lookup maps: a variable index into a map is what the linter rightly flags. */
export const SCOPES: readonly [DataScope, string, string][] = [
    [
        'own',
        DATA_SCOPE_LABELS.own,
        'Widzi kursantów, których prowadzi, i własne jazdy.',
    ],
    [
        'branches',
        DATA_SCOPE_LABELS.branches,
        'Widzi rekordy przypisanych oddziałów oraz swoje własne.',
    ],
    [
        'school',
        DATA_SCOPE_LABELS.school,
        'Widzi wszystkie rekordy szkoły, niezależnie od oddziału.',
    ],
];

export const scopeLabel = (scope: DataScope) =>
    SCOPES.find(([value]) => value === scope)?.[1] ?? '';

/** Which of the three states a pair of keys currently spells out. */
export const levelOf = (
    permissions: WorkPermissions,
    viewKey: string,
    manageKey: string,
): PairLevel => {
    if (held(permissions, manageKey)) return 'manage';
    if (held(permissions, viewKey)) return 'view';
    return 'none';
};

/** Managing implies viewing, so the control cannot show a state the server would rewrite. */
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

export const groupKeys = (group: PermissionGroup) => [
    ...group.pairs.flatMap((pair) => [pair.viewKey, pair.manageKey]),
    ...group.flags.map((flag) => flag.key),
];

export const groupCounts = (
    permissions: WorkPermissions,
    group: PermissionGroup,
) => {
    const set =
        group.pairs.filter(
            (pair) =>
                levelOf(permissions, pair.viewKey, pair.manageKey) !== 'none',
        ).length +
        group.flags.filter((flag) => held(permissions, flag.key)).length;
    return { set, total: group.pairs.length + group.flags.length };
};
