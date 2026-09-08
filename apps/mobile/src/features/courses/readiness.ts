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
    // NO_DATA is a backend automatic item with nothing recorded yet, kept
    // distinct from NOT_REQUIRED so the web checklist can say which it is. This
    // screen treats the two the same (`visibleReadinessItems`); the enum only
    // has to accept the value so a fresh course does not fail validation.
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

// `actionable` is the difference between "the school is looking at it" and "the
// school is waiting for you". A screen that paints both the same colour turns
// the list into homework the learner has already done.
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

// `verifiedAt` means the school reviewed the document, not that it approved it:
// `write.py` sets it identically for ACCEPTED, NEEDS_CORRECTION and REJECTED.
// So the label stays as neutral as the staff-facing FormalitiesCard, because a
// confirmation-sounding word under a rejection reason says the opposite.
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

// NOT_REQUIRED and NO_DATA both mean the item blocks nothing for the learner
// right now and disagree only on why: a rule that does not apply to this
// course, against the school not having recorded anything yet. The web
// checklist is read by staff who can act on that; this list cannot.
export function visibleReadinessItems(
    items: readonly CourseReadinessItem[],
): CourseReadinessItem[] {
    return items.filter(
        (item) => item.status !== 'NOT_REQUIRED' && item.status !== 'NO_DATA',
    );
}

// `status` reaches MISSING_DOCUMENTS whenever a required document is not yet
// ACCEPTED, which includes every document sitting in review with nothing left
// for the learner to send, and there the badge contradicts the same screen's
// caption. Only that sub-case is renamed: the backend's compound status also
// covers lesson hours and internal exams, and the office filters courses by it.
export function readinessBadgeLabel(readiness: CourseReadiness): string {
    if (readiness.status !== 'MISSING_DOCUMENTS') return readiness.badgeLabel;

    const learnerOwesADocument =
        outstandingDocuments(readiness.documents).length > 0;
    return learnerOwesADocument
        ? readiness.badgeLabel
        : 'Dokumenty w weryfikacji';
}
