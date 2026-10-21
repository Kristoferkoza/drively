import type { StatusPresentation } from '@/lib/status/presentation';
import { getPermissionLabel } from '@/lib/work-permissions';
import { safeGet } from '@/utils/safe-get';

import type { MembershipStatus } from './schemas';

// Mirrors the backend's transition matrix for the three targets an admin can
// pick: `invited` and `pending` describe how a membership starts, and `revoked`
// is terminal.
const REACHABLE_STATUS_TARGETS: Record<MembershipStatus, MembershipStatus[]> = {
    invited: [],
    pending: [],
    active: ['suspended', 'revoked'],
    suspended: ['active', 'revoked'],
    revoked: [],
};

export const getReachableMembershipStatusTargets = (
    status: MembershipStatus,
): MembershipStatus[] => safeGet(REACHABLE_STATUS_TARGETS, status) ?? [];

const MEMBERSHIP_STATUS_PRESENTATION: Record<
    MembershipStatus,
    StatusPresentation
> = {
    invited: { label: 'Zaproszony', variant: 'pending' },
    pending: { label: 'Oczekujący', variant: 'pending' },
    active: { label: 'Aktywny', variant: 'success' },
    suspended: { label: 'Zawieszony', variant: 'warning' },
    revoked: { label: 'Dostęp zakończony', variant: 'destructive' },
};

// A reader who cannot change the status is told who can, not what a change does.
export const getMembershipStatusDescription = (
    status: MembershipStatus,
    canEdit: boolean,
): string => {
    if (status === 'revoked')
        return 'Członkostwo zostało zakończone i nie da się go przywrócić.';
    if (canEdit)
        return 'Zmiana obowiązuje od razu i zostaje w historii członkostwa.';
    return `Status zmienia osoba z uprawnieniem „${getPermissionLabel('canManageStaffPermissions')}”, zwykle właściciel szkoły.`;
};

export const getMembershipStatusPresentation = (
    status: MembershipStatus,
): StatusPresentation =>
    safeGet(MEMBERSHIP_STATUS_PRESENTATION, status) ?? {
        label: status,
        variant: 'default',
    };

interface MembershipStatusActionCopy {
    buttonLabel: string;
    dialogTitle: string;
    dialogDescription: string;
    confirmLabel: string;
    successMessage: string;
    errorMessage: string;
    destructive: boolean;
    // Only the step with no way back is red; a suspension is undone by a restore.
    buttonVariant: 'outline' | 'destructive-outline';
}

// Only the three targets this screen ever offers (`active`, `suspended`,
// `revoked`) carry real copy; `invited`/`pending` are unreachable and would be
// a bug to render, so they fail loudly rather than showing blank buttons.
const REACHABLE_ACTION_COPY: Partial<
    Record<MembershipStatus, MembershipStatusActionCopy>
> = {
    active: {
        buttonLabel: 'Przywróć dostęp',
        dialogTitle: 'Przywrócić dostęp?',
        dialogDescription:
            'Osoba znów będzie aktywnym członkiem zespołu i odzyska dostęp do panelu szkoły z dotychczasowymi uprawnieniami.',
        confirmLabel: 'Przywróć dostęp',
        successMessage: 'Dostęp został przywrócony.',
        errorMessage:
            'Nie udało się przywrócić dostępu. Spróbuj ponownie za chwilę.',
        destructive: false,
        buttonVariant: 'outline',
    },
    suspended: {
        buttonLabel: 'Zawieś',
        dialogTitle: 'Zawiesić członkostwo?',
        dialogDescription:
            'Osoba natychmiast straci dostęp do panelu szkoły. Zostanie na liście zespołu ze statusem „Zawieszony”, a dostęp możesz jej później przywrócić.',
        confirmLabel: 'Zawieś członkostwo',
        successMessage: 'Członkostwo zostało zawieszone.',
        errorMessage:
            'Nie udało się zawiesić członkostwa. Spróbuj ponownie za chwilę.',
        destructive: true,
        buttonVariant: 'outline',
    },
    revoked: {
        buttonLabel: 'Zakończ członkostwo',
        dialogTitle: 'Zakończyć członkostwo?',
        dialogDescription:
            'Osoba natychmiast straci dostęp do panelu szkoły. Tej zmiany nie da się cofnąć: to jedyny ze statusów, z którego nie ma powrotu.',
        confirmLabel: 'Zakończ członkostwo',
        successMessage: 'Członkostwo zostało zakończone.',
        errorMessage:
            'Nie udało się zakończyć członkostwa. Spróbuj ponownie za chwilę.',
        destructive: true,
        buttonVariant: 'destructive-outline',
    },
};

export const getMembershipStatusActionCopy = (
    target: MembershipStatus,
): MembershipStatusActionCopy => {
    const copy = safeGet(REACHABLE_ACTION_COPY, target);
    if (!copy) {
        // Internal invariant, not user-facing copy: a caller passed a target
        // this screen never offers a button for.
        throw new Error(
            `"${target}" is not a reachable membership-status target.`,
        );
    }
    return copy;
};
