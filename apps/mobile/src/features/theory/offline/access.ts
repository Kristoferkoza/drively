import { formatDate, toWarsawISODate } from '@/lib/date';

import type { OfflineState } from './storage';

// Someone who paid for a year should not lose access because they spent a week
// without signal, so this is generous. It exists so a device cannot be kept
// offline forever to outlive a cancelled subscription, not to police a commute.
export const MAX_DAYS_WITHOUT_CONTACT = 30;

/** How long the files survive after access ends, before they are swept. */
export const DAYS_BEFORE_SWEEP = 60;

const DAY_MS = 24 * 60 * 60 * 1000;

export type OfflineAccess =
    | { state: 'valid'; expiresAt: Date | null }
    | { state: 'expired'; expiredAt: Date }
    | { state: 'stale'; lastContactAt: Date }
    | { state: 'clock-rolled-back' };

// Offline is exactly when the server cannot be reached, so the answer has to
// come from what the download itself carries.
export function evaluateOfflineAccess(
    state: OfflineState,
    now: Date = new Date(),
): OfflineAccess {
    const highestSeen = new Date(state.highestSeenAt);

    // A clock turned back below the furthest point we have already seen is not a
    // timezone change, it is an attempt to undo an expiry. One stored number
    // rather than a signing scheme: what this protects is a practice exam.
    if (now.getTime() < highestSeen.getTime() - DAY_MS) {
        return { state: 'clock-rolled-back' };
    }

    if (state.accessExpiresAt) {
        const expiresAt = new Date(state.accessExpiresAt);
        if (now.getTime() >= expiresAt.getTime()) {
            return { state: 'expired', expiredAt: expiresAt };
        }
    }

    // Measured from the last time the server was actually reached, not from the
    // download. Reading it from `downloadedAt` meant the clock never restarted:
    // offline study died thirty days after the download however often the phone
    // had spoken to us since, which is the opposite of what this gate is for.
    const lastContact = new Date(state.lastContactAt ?? state.downloadedAt);
    const daysSinceContact = (now.getTime() - lastContact.getTime()) / DAY_MS;
    if (daysSinceContact > MAX_DAYS_WITHOUT_CONTACT) {
        return { state: 'stale', lastContactAt: lastContact };
    }

    return {
        state: 'valid',
        expiresAt: state.accessExpiresAt
            ? new Date(state.accessExpiresAt)
            : null,
    };
}

// Every branch names what to do next, because a bare "offline mode is
// unavailable" reads as a broken app rather than a lapsed subscription or a
// clock somebody moved.
export function describeOfflineAccess(access: OfflineAccess): string {
    switch (access.state) {
        case 'valid':
            return access.expiresAt
                ? `Nauka bez internetu działa do ${formatDate(toWarsawISODate(access.expiresAt))}`
                : 'Nauka bez internetu działa bezterminowo';
        case 'expired':
            return 'Dostęp wygasł. Odnów subskrypcję, żeby uczyć się dalej. Pobrane pliki zostają na telefonie.';
        case 'stale':
            return `Telefon nie łączył się z serwerem od ${formatDate(toWarsawISODate(access.lastContactAt))}. Połącz się, żeby sprawdzić aktualność bazy.`;
        case 'clock-rolled-back':
            return 'Zegar telefonu został cofnięty. Połącz się z internetem, żeby potwierdzić dostęp.';
    }
}

/** Whether the downloaded files are old enough to be swept. */
export function isSweepable(
    state: OfflineState,
    now: Date = new Date(),
): boolean {
    if (!state.accessExpiresAt) {
        return false;
    }
    const expiredFor =
        (now.getTime() - new Date(state.accessExpiresAt).getTime()) / DAY_MS;
    return expiredFor > DAYS_BEFORE_SWEEP;
}

// Deleting the files the day access ends would punish whoever renews a day
// later, so a lapsed subscription keeps its download until the sweep.
// `highestSeenAt` is set to now rather than kept at the highest value ever
// seen: a phone whose clock ran a year ahead for one moment recorded that year,
// and every later reading then looked like a rollback, locking study for good.
export function recordContact(
    state: OfflineState,
    accessExpiresAt: string | null,
    now: Date = new Date(),
): OfflineState {
    const stamp = now.toISOString();
    return {
        ...state,
        accessExpiresAt,
        lastContactAt: stamp,
        highestSeenAt: stamp,
    };
}
