// Only the state exam is the learner's to enter: an internal exam is the
// school's assessment, and the practical WORD result is set from the register.
// The backend refuses both, so this never sends them.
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

// The hour comes off a WORD printout, so it belongs to the school's clock and to
// nobody else's. The naive `YYYY-MM-DDTHH:mm` is enough, because Django runs in
// Europe/Warsaw and reads a naive value as school time. No arithmetic, no DST edge.
export function toScheduledAt(date: string, time: string): string | null {
    if (!DATE_PATTERN.test(date) || !TIME_PATTERN.test(time)) return null;

    const [year = 0, month = 0, day = 0] = date.split('-').map(Number);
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

// Editing starts from what is stored: a blank date that saves would move an exam
// nobody meant to touch. Read in the school's zone for the same reason the write
// uses it, or opening an exam and pressing save would shift it.
export function fromScheduledAt(iso: string | null): {
    date: string;
    time: string;
} {
    if (!iso) return { date: '', time: '' };

    // A value with no zone designator is already school time: that is what web sends
    // and what `toScheduledAt` builds. `new Date` would parse it against whatever
    // zone the phone is in, so it is read as text instead.
    const naive = iso.match(/^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):([0-5]\d)/);
    if (naive && !/(Z|[+-]\d{2}:?\d{2})$/.test(iso)) {
        const [, day = '', hours = '', minutes = ''] = naive;
        return { date: day, time: `${hours}:${minutes}` };
    }

    const at = new Date(iso);
    if (Number.isNaN(at.getTime())) return { date: '', time: '' };

    return { date: toWarsawISODate(at), time: toWarsawClockTime(at) };
}

export type DraftError = { field: 'date' | 'time'; message: string };

// The time is required together with the date rather than defaulted to
// midnight: a WORD slot always has an hour, and a silent 00:00 would put a
// reminder in the middle of the night for an exam at noon.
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
