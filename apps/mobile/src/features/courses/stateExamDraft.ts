/**
 * The learner's own WORD exam date, as a payload the API accepts.
 *
 * Only the state exam is theirs to enter: an internal exam is the school's
 * assessment, and the practical WORD result is set from the register, never by
 * the person who took it (the backend refuses both, so this never sends them).
 */
import { toWarsawClockTime, toWarsawISODate } from '@/lib/date';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export type StateExamDraft = {
    examType: 'THEORY' | 'PRACTICAL';
    date: string;
    time: string;
    resultNote: string;
};

export const EMPTY_STATE_EXAM_DRAFT: StateExamDraft = {
    examType: 'THEORY',
    date: '',
    time: '',
    resultNote: '',
};

export type StateExamPayload = {
    examKind: 'STATE';
    examType: 'THEORY' | 'PRACTICAL';
    scheduledAt: string;
    resultNote?: string;
};

/**
 * The date and the time as the school's wall clock, which is what the API wants.
 *
 * The hour comes off a WORD printout, so it belongs to the school's clock and to
 * nobody else's: a learner entering their Warsaw exam from a phone set to London
 * means 09:00 in Warsaw, not 09:00 in London. This used to build a `Date` from
 * the *device* calendar and send `toISOString()`, which is only correct while the
 * phone happens to sit in `Europe/Warsaw`; an hour away, the school panel showed
 * an exam an hour off (L26-HYG-14).
 *
 * The fix is to send exactly what web sends: a naive `YYYY-MM-DDTHH:mm`. Django
 * runs with `TIME_ZONE = "Europe/Warsaw"` and `USE_TZ = True`, so it reads a
 * naive value as school time. No arithmetic here means no DST edge case either.
 */
export function toScheduledAt(date: string, time: string): string | null {
    if (!DATE_PATTERN.test(date) || !TIME_PATTERN.test(time)) return null;

    const [year, month, day] = date.split('-').map(Number);
    // Rejects 2026-02-30 and friends: the regex only proves the shape.
    const asUtc = new Date(Date.UTC(year, month - 1, day));
    if (
        asUtc.getUTCFullYear() !== year ||
        asUtc.getUTCMonth() !== month - 1 ||
        asUtc.getUTCDate() !== day
    ) {
        return null;
    }

    return `${date}T${time}`;
}

/**
 * Splits a stored instant back into the two fields the form edits.
 *
 * Editing has to start from what is stored: a blank date that saves would move
 * an exam nobody meant to touch. Read in the school's zone for the same reason
 * the write uses it, and this half matters just as much: fixing the write alone
 * would leave the form opening on the device's hour and saving the school's, so
 * merely opening an exam and pressing save would shift it.
 */
export function fromScheduledAt(iso: string | null): {
    date: string;
    time: string;
} {
    if (!iso) return { date: '', time: '' };

    // A value with no zone designator is already school time: that is the shape
    // web sends and the shape `toScheduledAt` builds. Handing it to `new Date`
    // would parse it against whatever zone the phone is in, which is the very
    // ambiguity this row exists to remove, so it is read as text instead.
    const naive = iso.match(/^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):([0-5]\d)/);
    if (naive && !/(Z|[+-]\d{2}:?\d{2})$/.test(iso)) {
        return { date: naive[1], time: `${naive[2]}:${naive[3]}` };
    }

    const at = new Date(iso);
    if (Number.isNaN(at.getTime())) return { date: '', time: '' };

    return { date: toWarsawISODate(at), time: toWarsawClockTime(at) };
}

export type DraftError = { field: 'date' | 'time'; message: string };

/**
 * What is missing before this can be sent.
 *
 * The time is required together with the date rather than defaulted to midnight:
 * a WORD slot always has an hour, and a silent 00:00 would put a reminder in the
 * middle of the night for an exam at noon.
 */
export function validateStateExamDraft(
    draft: StateExamDraft,
): DraftError | null {
    if (!draft.date) {
        return { field: 'date', message: 'Podaj datę egzaminu.' };
    }
    if (!draft.time) {
        return { field: 'time', message: 'Podaj godzinę egzaminu.' };
    }
    if (toScheduledAt(draft.date, draft.time) === null) {
        return { field: 'date', message: 'Ten termin jest nieprawidłowy.' };
    }
    return null;
}

export function toStateExamPayload(draft: StateExamDraft): StateExamPayload {
    const scheduledAt = toScheduledAt(draft.date, draft.time);
    if (scheduledAt === null) {
        throw new Error(
            'validateStateExamDraft must pass before building a payload',
        );
    }

    const note = draft.resultNote.trim();
    return {
        examKind: 'STATE',
        examType: draft.examType,
        scheduledAt,
        ...(note ? { resultNote: note } : {}),
    };
}
