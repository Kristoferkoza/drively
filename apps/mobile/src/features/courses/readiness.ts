import { z } from 'zod';

import { fetchValidated } from '@/lib/api/client';
import { formatDate } from '@/lib/date';

// The payload also carries `manual`, the flags a school employee ticks, which the
// learner screen has no business showing: what matters is what is still on them,
// not which checkbox the office used.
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
    // NO_DATA is an automatic item with nothing recorded yet, kept distinct so the
    // web checklist can say which it is. This screen treats the two the same; the
    // enum only has to accept the value so a fresh course still validates.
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
// the list into homework the learner has already done. Labels and tones follow
// web lib/status/documents.ts (validate-status-label-parity.mjs pins them): a
// rejected document reads "Do poprawy", because the learner is told what to
// fix, not what the reviewer picked.
export const DOCUMENT_STATUS: Record<
    CourseDocumentStatus,
    {
        label: string;
        variant: 'success' | 'warning' | 'destructive' | 'pending';
        actionable: boolean;
    }
> = {
    MISSING: { label: 'Brak', variant: 'warning', actionable: true },
    RECEIVED: { label: 'Otrzymany', variant: 'pending', actionable: false },
    PENDING: { label: 'Do weryfikacji', variant: 'pending', actionable: false },
    NEEDS_CORRECTION: {
        label: 'Do poprawy',
        variant: 'destructive',
        actionable: true,
    },
    ACCEPTED: { label: 'Zaakceptowany', variant: 'success', actionable: false },
    REJECTED: { label: 'Do poprawy', variant: 'destructive', actionable: true },
};

// `verifiedAt` means the school reviewed the document, not that it approved it: it
// is set identically for every outcome. So the label stays neutral, because a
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

// NOT_REQUIRED and NO_DATA both mean the item blocks nothing right now and disagree
// only on why. The web checklist is read by staff who can act on that; this cannot.
export function visibleReadinessItems(
    items: readonly CourseReadinessItem[],
): CourseReadinessItem[] {
    return items.filter(
        (item) => item.status !== 'NOT_REQUIRED' && item.status !== 'NO_DATA',
    );
}

// `status` reaches MISSING_DOCUMENTS whenever a required document is not yet
// accepted, including one in review with nothing left for the learner to send. Only
// that sub-case is renamed: the office filters courses by the compound status.
export function readinessBadgeLabel(readiness: CourseReadiness): string {
    if (readiness.status !== 'MISSING_DOCUMENTS') return readiness.badgeLabel;

    const learnerOwesADocument =
        outstandingDocuments(readiness.documents).length > 0;
    return learnerOwesADocument
        ? readiness.badgeLabel
        : 'Dokumenty w weryfikacji';
}
