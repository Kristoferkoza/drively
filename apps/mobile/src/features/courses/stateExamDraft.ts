/**
 * The learner's own WORD exam date, as a payload the API accepts.
 *
 * Only the state exam is theirs to enter: an internal exam is the school's
 * assessment, and the practical WORD result is set from the register, never by
 * the person who took it (the backend refuses both, so this never sends them).
 */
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
 * The date and the time as one instant, in the phone's own zone.
 *
 * Built from local calendar fields rather than by string concatenation with a
 * `Z`: an exam at 08:00 in Kraków is not 08:00 UTC, and the register slot is a
 * wall-clock time the learner reads off a printout.
 */
export function toScheduledAt(date: string, time: string): string | null {
    const [year, month, day] = date.split('-').map(Number);
    const [hour, minute] = time.split(':').map(Number);
    if (!year || !month || !day) return null;
    if (!Number.isFinite(hour) || !Number.isFinite(minute)) return null;

    const at = new Date(year, month - 1, day, hour, minute, 0, 0);
    return Number.isNaN(at.getTime()) ? null : at.toISOString();
}

/**
 * Splits a stored instant back into the two fields the form edits.
 *
 * Editing has to start from what is stored: a blank date that saves would move
 * an exam nobody meant to touch.
 */
export function fromScheduledAt(iso: string | null): {
    date: string;
    time: string;
} {
    if (!iso) return { date: '', time: '' };
    const at = new Date(iso);
    if (Number.isNaN(at.getTime())) return { date: '', time: '' };

    const pad = (n: number) => String(n).padStart(2, '0');
    return {
        date: `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`,
        time: `${pad(at.getHours())}:${pad(at.getMinutes())}`,
    };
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
