import { z } from 'zod';

import { apiFetch, fetchValidated } from '@/lib/api/client';
import { LIST_PAGE_LIMIT } from '@/lib/listPage';

/**
 * One thing the school still owes somebody.
 *
 * The backend decides what belongs here, which bucket it falls in and whether
 * it is urgent (`apps.schools.selectors.operations_inbox`). The client shows
 * that answer: re-deriving urgency from a due date would be a second opinion,
 * and the two would disagree the day the school changed its reminder hours.
 */
const inboxItemSchema = z.object({
    id: z.string(),
    eventType: z.string(),
    bucket: z.string(),
    urgent: z.boolean(),
    dueAt: z.string().nullable(),
    title: z.string(),
    subjectType: z.string(),
    subjectUuid: z.string(),
    // Null on items that hang off no enrolment; every write in this domain is
    // addressed through one, so its absence means the row can be read but not
    // acted on.
    enrollmentUuid: z.string().nullable().default(null),
    student: z
        .object({ uuid: z.string().nullish(), name: z.string().default('') })
        .nullish(),
    instructor: z
        .object({ uuid: z.string().nullish(), name: z.string().default('') })
        .nullish(),
    // Present only on VEHICLE_DOCUMENT_EXPIRING, where the subject is a
    // vehicle rather than a person, so it cannot ride in student/instructor
    // above (QA-MOBILE-019).
    vehicle: z
        .object({
            uuid: z.string(),
            brand: z.string(),
            model: z.string(),
            registrationNumber: z.string(),
        })
        .nullish(),
});

export const inboxSchema = z.object({
    items: z.array(inboxItemSchema),
    counts: z.object({
        urgent: z.number().int().default(0),
        // Computed by the backend from the school's whole, unfiltered set
        // (apps.schools.selectors.operations_inbox.build_school_operations_inbox),
        // so it stays true even when `items` above is one page or one bucket:
        // it is what labels the bucket picker, not a count of what arrived.
        byBucket: z
            .array(z.object({ bucket: z.string(), count: z.number().int() }))
            .default([]),
    }),
    totalCount: z.number().int(),
});

export type InboxItem = z.infer<typeof inboxItemSchema>;
export type OperationsInbox = z.infer<typeof inboxSchema>;

export function fetchOperationsInbox(
    schoolUuid: string,
    bucket?: string,
): Promise<OperationsInbox> {
    // The backend caps `limit` at its own ceiling (100), so asking for more
    // would be refused; asking for less would hide rows for no reason. Picking
    // one bucket (QA-MOBILE-018) narrows the *set*, not this page size, which
    // is why a single bucket the school has fewer than 100 of always shows in
    // full even though the unfiltered inbox does not.
    const query = new URLSearchParams({ limit: String(LIST_PAGE_LIMIT) });
    if (bucket) query.set('bucket', bucket);

    return fetchValidated(
        inboxSchema,
        `/api/v1/schools/memberships/${schoolUuid}/operations/inbox/?${query.toString()}`,
    );
}

/**
 * Withdraws a pending instructor proposal.
 *
 * The one quick action the inbox offers, and the only one that qualifies: the
 * row already says everything the decision needs (whose proposal, how long it
 * has sat there), and withdrawing is reversible - the school proposes again.
 *
 * Accepting a document or assigning an instructor are deliberately NOT here.
 * The first is a judgement about a file nobody looked at from this screen; the
 * second needs a picker. Both belong where the context is.
 */
export function cancelInstructorProposal(
    schoolUuid: string,
    enrollmentUuid: string,
    proposalUuid: string,
): Promise<unknown> {
    return apiFetch(
        `/api/v1/schools/memberships/${schoolUuid}/students/${enrollmentUuid}/instructor-proposals/${proposalUuid}/cancel/`,
        { method: 'PATCH', body: {} },
    );
}
