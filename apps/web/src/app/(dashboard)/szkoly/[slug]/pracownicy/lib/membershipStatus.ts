import type { StatusPresentation } from '@/lib/status/presentation';
import { safeGet } from '@/utils/safeGet';

import type { MembershipStatus } from './schemas';

// Mirrors the backend's validated transition matrix
// (`apps.schools.services.membership._ALLOWED_TRANSITIONS`) for the three
// targets an admin can pick from the staff card (QA-WEB-037): `invited` and
// `pending` describe how a membership starts, never something this screen
// offers to set. `revoked` has no outgoing transition, it is terminal.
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

export const getMembershipStatusPresentation = (
    status: MembershipStatus,
): StatusPresentation =>
    safeGet(MEMBERSHIP_STATUS_PRESENTATION, status) ?? {
        label: status,
        variant: 'secondary',
    };

interface MembershipStatusActionCopy {
    buttonLabel: string;
    dialogTitle: string;
    dialogDescription: string;
    confirmLabel: string;
    successMessage: string;
    errorMessage: string;
    destructive: boolean;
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
        errorMessage: 'Nie udało się przywrócić dostępu.',
        destructive: false,
    },
    suspended: {
        buttonLabel: 'Zawieś',
        dialogTitle: 'Zawiesić członkostwo?',
        dialogDescription:
            'Osoba natychmiast straci dostęp do panelu szkoły. Członkostwo zostaje na liście zespołu ze statusem „Nieaktywny” i można je później przywrócić.',
        confirmLabel: 'Zawieś członkostwo',
        successMessage: 'Członkostwo zostało zawieszone.',
        errorMessage: 'Nie udało się zawiesić członkostwa.',
        destructive: true,
    },
    revoked: {
        buttonLabel: 'Zakończ członkostwo',
        dialogTitle: 'Zakończyć członkostwo?',
        dialogDescription:
            'Osoba natychmiast straci dostęp do panelu szkoły. Tej zmiany nie da się cofnąć: to jedyny ze statusów, z którego nie ma powrotu.',
        confirmLabel: 'Zakończ członkostwo',
        successMessage: 'Członkostwo zostało zakończone.',
        errorMessage: 'Nie udało się zakończyć członkostwa.',
        destructive: true,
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
