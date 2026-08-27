import { z } from 'zod';

import { fetchValidated } from '@/lib/api/client';
import { formatDate } from '@/lib/date';

// Read subset of GET /api/v1/schools/my-courses/{uuid}/readiness/
// (CourseReadinessSerializer). The payload also carries `manual`, the flags a
// school employee ticks, which the learner screen has no business showing:
// what matters to the learner is what is still on them, not which checkbox the
// office used.
const documentStatusSchema = z.enum([
    'MISSING',
    'RECEIVED',
    'PENDING',
    'NEEDS_CORRECTION',
    'ACCEPTED',
    'REJECTED',
]);

export type CourseDocumentStatus = z.infer<typeof documentStatusSchema>;

const courseDocumentSchema = z.object({
    uuid: z.string(),
    type: z.string(),
    typeLabel: z.string(),
    typeDescription: z.string().default(''),
    status: documentStatusSchema,
    required: z.boolean(),
    documentNumber: z.string().default(''),
    note: z.string().default(''),
    verifiedAt: z.string().nullable(),
});

const readinessItemSchema = z.object({
    key: z.string(),
    label: z.string(),
    description: z.string().default(''),
    // QA-DESIGN-042: NO_DATA is a backend automatic item with nothing
    // recorded yet (for example an empty theory-attendance register), kept
    // distinct from NOT_REQUIRED so the web checklist can label it as "brak
    // danych" instead of the misleading "niewymagane". This screen treats the
    // two the same (see `visibleReadinessItems`), the enum only needs to
    // accept the value so a fresh course does not fail validation.
    status: z.enum(['COMPLETED', 'MISSING', 'NOT_REQUIRED', 'NO_DATA']),
    required: z.boolean(),
    automatic: z.boolean(),
});

const courseReadinessSchema = z.object({
    status: z.string(),
    badgeLabel: z.string(),
    theoryExamReady: z.boolean(),
    practicalExamReady: z.boolean(),
    pkkNumber: z.string().default(''),
    items: z.array(readinessItemSchema),
    documents: z.array(courseDocumentSchema),
});

export type CourseDocument = z.infer<typeof courseDocumentSchema>;
export type CourseReadinessItem = z.infer<typeof readinessItemSchema>;
export type CourseReadiness = z.infer<typeof courseReadinessSchema>;

export function fetchCourseReadiness(uuid: string): Promise<CourseReadiness> {
    return fetchValidated(
        courseReadinessSchema,
        `/api/v1/schools/my-courses/${uuid}/readiness/`,
    );
}

/**
 * How a document status reads to the learner, and whether it is their move.
 *
 * `actionable` is the difference between "the school is looking at it" and "the
 * school is waiting for you". A screen that paints both the same colour turns
 * the list into homework the learner has already done.
 */
export const DOCUMENT_STATUS: Record<
    CourseDocumentStatus,
    {
        label: string;
        variant: 'success' | 'warning' | 'destructive' | 'pending';
        actionable: boolean;
    }
> = {
    MISSING: { label: 'Brak', variant: 'pending', actionable: true },
    RECEIVED: { label: 'Otrzymany', variant: 'pending', actionable: false },
    PENDING: { label: 'Do weryfikacji', variant: 'pending', actionable: false },
    NEEDS_CORRECTION: {
        label: 'Do poprawy',
        variant: 'warning',
        actionable: true,
    },
    ACCEPTED: { label: 'Zaakceptowany', variant: 'success', actionable: false },
    REJECTED: { label: 'Odrzucony', variant: 'destructive', actionable: true },
};

/**
 * The "someone looked at this" line under a document, worded the same
 * neutral way the staff-facing `FormalitiesCard` already words it
 * ("Sprawdzony", not "Zweryfikowany"). `verifiedAt` means the school reviewed
 * the document, not that it approved it (`write.py` sets it identically for
 * `ACCEPTED`, `NEEDS_CORRECTION` and `REJECTED`), so the same confirmation-
 * sounding word directly under a rejection reason told the learner the
 * opposite of what happened.
 */
export function documentReviewedLabel(document: CourseDocument): string | null {
    if (!document.verifiedAt) return null;
    return `Sprawdzony: ${formatDate(document.verifiedAt)}`;
}

/** Documents the learner still has to do something about, most urgent first. */
export function outstandingDocuments(
    documents: readonly CourseDocument[],
): CourseDocument[] {
    return documents.filter(
        (document) =>
            document.required && DOCUMENT_STATUS[document.status].actionable,
    );
}

/**
 * Items worth a row on "Lista gotowości".
 *
 * NOT_REQUIRED and NO_DATA (QA-DESIGN-042) both mean the item blocks nothing
 * for the learner right now, they only disagree on *why*: NOT_REQUIRED is a
 * rule that does not apply to this course, NO_DATA is the school not having
 * recorded anything yet. The web checklist, read by school staff who can act
 * on "nothing recorded yet", spells out that difference; this learner-facing
 * list has no action to offer for either case, so both stay off it.
 */
export function visibleReadinessItems(
    items: readonly CourseReadinessItem[],
): CourseReadinessItem[] {
    return items.filter(
        (item) => item.status !== 'NOT_REQUIRED' && item.status !== 'NO_DATA',
    );
}

/**
 * The exam-readiness badge text, corrected for the one state where the raw
 * backend label reads like homework the learner has not done.
 *
 * `status` reaches `MISSING_DOCUMENTS` whenever a required document is not
 * yet `ACCEPTED`, which is also true while every document sits in `PENDING`
 * review with nothing left for the learner to send: the same screen's own
 * caption ("nic Cię nie blokuje") reads `actionable` instead, and disagrees
 * with the badge for exactly that state. This keeps the backend's compound
 * exam-readiness status untouched (it also covers lesson hours and internal
 * exams, and the office still filters courses by it) and only renames the
 * one document sub-case where "brakuje" ("missing") is the wrong word for
 * "submitted, awaiting review".
 */
export function readinessBadgeLabel(readiness: CourseReadiness): string {
    if (readiness.status !== 'MISSING_DOCUMENTS') return readiness.badgeLabel;

    const learnerOwesADocument =
        outstandingDocuments(readiness.documents).length > 0;
    return learnerOwesADocument
        ? readiness.badgeLabel
        : 'Dokumenty w weryfikacji';
}
