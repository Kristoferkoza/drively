import { type AvailabilityException, type NewException } from './api';

export type ExceptionDraft = {
    date: string;
    from: string;
    to: string;
    isAvailable: boolean;
    note: string;
};

// A mirror of the server rule, never a replacement for it: the backend rejects
// the same three things, but finding out here costs no round trip.
export function validateDraft(draft: ExceptionDraft): string | null {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.date)) {
        return 'Podaj datę w formacie RRRR-MM-DD.';
    }
    if (!isTime(draft.from) || !isTime(draft.to)) {
        return 'Podaj godziny w formacie GG:MM.';
    }
    if (draft.to <= draft.from) {
        return 'Godzina zakończenia musi być późniejsza niż rozpoczęcia.';
    }
    return null;
}

// 'HH:MM' with real hours and minutes - '25:00' parses as a string comparison
// but is not a time, and the server would reject it after the round trip.
function isTime(value: string): boolean {
    const match = /^(\d{2}):(\d{2})$/.exec(value);
    if (!match) return false;
    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    return hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59;
}

export function toPayload(draft: ExceptionDraft): NewException {
    return {
        date: draft.date,
        from: draft.from,
        to: draft.to,
        isAvailable: draft.isAvailable,
        note: draft.note.trim(),
    };
}

// Past exceptions are kept rather than hidden: an instructor checking why a
// Tuesday had no lessons needs to see the day off they booked.
export function splitByDate(
    exceptions: readonly AvailabilityException[],
    today: string,
): { upcoming: AvailabilityException[]; past: AvailabilityException[] } {
    const sorted = [...exceptions].sort(
        (a, b) => a.date.localeCompare(b.date) || a.from.localeCompare(b.from),
    );

    return {
        upcoming: sorted.filter((item) => item.date >= today),
        past: sorted.filter((item) => item.date < today).reverse(),
    };
}
