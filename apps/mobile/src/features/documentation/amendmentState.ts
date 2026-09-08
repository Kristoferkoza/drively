import { type LessonAmendment } from './api';

const MIN_REASON_LENGTH = 10;

export type AmendmentDraft = {
    fieldName: string;
    newValue: string;
    reason: string;
};

// The reason floor is this client's own: the server accepts any non-blank
// string. A correction to a locked legal record is read later by somebody
// deciding whether it was legitimate, and a one-word reason tells them nothing.
export function validateAmendment(draft: AmendmentDraft): string | null {
    if (!draft.fieldName) return 'Wybierz pole, które ma być poprawione.';
    if (!draft.newValue.trim()) return 'Podaj nową wartość.';
    if (draft.reason.trim().length < MIN_REASON_LENGTH) {
        return 'Opisz powód korekty pełnym zdaniem, ktoś będzie to czytał, oceniając, czy zmiana była zasadna.';
    }
    return null;
}

export type AmendmentGroups = {
    pending: LessonAmendment[];
    settled: LessonAmendment[];
};

// A pending request is the only kind the instructor can act on, namely by
// waiting rather than filing duplicates; settled ones are history, newest first.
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

// One open request per field: two pending corrections to the same field leave
// the school choosing which one to approve, and whichever loses still sits in
// the record as a rejected change nobody meant to make.
export function canRequestFor(
    fieldName: string,
    amendments: readonly LessonAmendment[],
): boolean {
    return !groupAmendments(amendments).pending.some(
        (amendment) => amendment.fieldName === fieldName,
    );
}
