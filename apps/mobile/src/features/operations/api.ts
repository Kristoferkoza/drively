import { z } from 'zod';

import { apiFetch, fetchValidated } from '@/lib/api/client';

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
});

const inboxSchema = z.object({
    items: z.array(inboxItemSchema),
    counts: z.object({
        urgent: z.number().int().default(0),
    }),
    totalCount: z.number().int(),
});

export type InboxItem = z.infer<typeof inboxItemSchema>;
export type OperationsInbox = z.infer<typeof inboxSchema>;

export function fetchOperationsInbox(
    schoolUuid: string,
    bucket?: string,
): Promise<OperationsInbox> {
    const query = new URLSearchParams({ limit: '50' });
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
