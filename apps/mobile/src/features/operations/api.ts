import { z } from 'zod';

import { apiFetch, fetchValidated } from '@/lib/api/client';
import { LIST_PAGE_LIMIT } from '@/lib/listPage';

// The backend decides what belongs here, which bucket it falls in and whether
// it is urgent. Re-deriving urgency from a due date would be a second opinion,
// and the two would disagree the day the school changed its reminder hours.
const inboxItemSchema = z.object({
    id: z.string(),
    eventType: z.string(),
    bucket: z.string(),
    urgent: z.boolean(),
    dueAt: z.string().nullable(),
    title: z.string(),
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
    // above.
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
        // Computed by the backend from the school's whole, unfiltered set, so it
        // stays true even when `items` is one page or one bucket: it labels the
        // bucket picker, it is not a count of what arrived.
        byBucket: z
            .array(z.object({ bucket: z.string(), count: z.number().int() }))
            .default([]),
    }),
    totalCount: z.number().int(),
    // Per bucket after the bucket filter and before the page limit: what a heading holds.
    totalByBucket: z
        .array(z.object({ bucket: z.string(), count: z.number().int() }))
        .default([]),
});

export type InboxItem = z.infer<typeof inboxItemSchema>;
export type OperationsInbox = z.infer<typeof inboxSchema>;

export function fetchOperationsInbox(
    schoolUuid: string,
    bucket?: string,
): Promise<OperationsInbox> {
    // The backend caps `limit` at 100, so asking for more would be refused and less
    // would hide rows. Picking one bucket narrows the set, not this page size, which
    // is why a bucket under 100 always shows in full though the whole inbox does not.
    const query = new URLSearchParams({ limit: String(LIST_PAGE_LIMIT) });
    if (bucket) query.set('bucket', bucket);

    return fetchValidated(
        inboxSchema,
        `/api/v1/schools/memberships/${schoolUuid}/operations/inbox/?${query.toString()}`,
    );
}

// The one quick action the inbox offers, and the only one that qualifies: the row
// carries the whole decision and withdrawing is reversible. Accepting a document is a
// judgement about a file nobody opened here, and assigning needs a picker.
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
