import { type LessonAmendment } from './api';

const MIN_REASON_LENGTH = 10;

export type AmendmentDraft = {
    fieldName: string;
    newValue: string;
    reason: string;
};

/**
 * Whether this correction can be sent, and what to say when it cannot.
 *
 * The reason floor is this client's own, not the backend's: the server accepts
 * any non-blank string. But a correction to a locked legal record is read later
 * by somebody deciding whether it was legitimate, and "poprawka" tells them
 * nothing. Asking for a sentence costs one moment now and saves the whole point
 * of the trail later.
 */
export function validateAmendment(draft: AmendmentDraft): string | null {
    if (!draft.fieldName) return 'Wybierz pole, które ma być poprawione.';
    if (!draft.newValue.trim()) return 'Podaj nową wartość.';
    if (draft.reason.trim().length < MIN_REASON_LENGTH) {
        return 'Opisz powód korekty pełnym zdaniem — ktoś będzie to czytał, oceniając, czy zmiana była zasadna.';
    }
    return null;
}

export type AmendmentGroups = {
    pending: LessonAmendment[];
    settled: LessonAmendment[];
};

/**
 * Corrections split by whether the school still owes an answer.
 *
 * A pending request is the only kind the instructor can do anything about
 * (namely wait, or stop filing duplicates); settled ones are history and read
 * newest first.
 */
export function groupAmendments(
    amendments: readonly LessonAmendment[],
): AmendmentGroups {
    // Lowercase only: LessonEntryAmendmentSerializer.get_status lowercases the
    // TextChoices value, so 'PENDING' never reaches the client.
    const isPending = (amendment: LessonAmendment) =>
        amendment.status === 'pending';

    return {
        pending: amendments.filter(isPending),
        settled: amendments
            .filter((amendment) => !isPending(amendment))
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    };
}

/**
 * Whether filing another correction makes sense right now.
 *
 * One open request per field at a time: two pending corrections to the same
 * field leave the school choosing which one to approve, and whichever loses
 * still sits in the record as a rejected change nobody meant to make.
 */
export function canRequestFor(
    fieldName: string,
    amendments: readonly LessonAmendment[],
): boolean {
    return !groupAmendments(amendments).pending.some(
        (amendment) => amendment.fieldName === fieldName,
    );
}
