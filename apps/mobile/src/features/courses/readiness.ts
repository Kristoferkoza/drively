import { z } from 'zod';

import { fetchValidated } from '@/lib/api/client';

// Read subset of GET /api/v1/schools/my-courses/{uuid}/readiness/
// (CourseReadinessSerializer). The payload also carries `manual` — the flags a
// school employee ticks — which the learner screen has no business showing:
// what matters to the learner is what is still on them, not which checkbox the
// office used.
export const documentStatusSchema = z.enum([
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
    status: z.enum(['COMPLETED', 'MISSING', 'NOT_REQUIRED']),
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

/** Documents the learner still has to do something about, most urgent first. */
export function outstandingDocuments(
    documents: readonly CourseDocument[],
): CourseDocument[] {
    return documents.filter(
        (document) =>
            document.required && DOCUMENT_STATUS[document.status].actionable,
    );
}
