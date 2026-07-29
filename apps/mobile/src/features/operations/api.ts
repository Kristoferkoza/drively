import { z } from 'zod';

import { fetchValidated } from '@/lib/api/client';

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
