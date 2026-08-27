import { z } from 'zod';

import { createRawSchema, dateTimeSchema } from '@/lib/schemas/transforms';

// L26-MKT-01: inquiries from learners who have not enrolled, and may never.
const studentLeadListSchema = z.object({
    leads: z.array(
        z.object({
            uuid: z.string(),
            name: z.string(),
            phone: z.string(),
            email: z.string(),
            category: z.string(),
            message: z.string(),
            status: z.string(),
            statusLabel: z.string(),
            createdAt: dateTimeSchema,
            handledAt: dateTimeSchema.nullable(),
            handledByName: z.string(),
            // L26-MKT-04: a place in the queue for a full offer, rather than a
            // question. Defaults keep an older response parsing.
            offerName: z.string().optional().default(''),
            isWaitingForSeat: z.boolean().optional().default(false),
        }),
    ),
    newCount: z.number(),
    waitingCount: z.number().optional().default(0),
});

export const rawStudentLeadListSchema = createRawSchema(studentLeadListSchema);

export type StudentLeadList = z.infer<typeof studentLeadListSchema>;

export const studentLeadStatusSchema = z.object({
    schoolSlug: z.string().min(1),
    leadUuid: z.string().min(1),
    status: z.enum(['NEW', 'CONTACTED', 'CLOSED']),
});

// QA-WEB-052: deleting an inquiry at the request of the person who left it,
// independent of the school's status buttons above.
export const studentLeadDeleteSchema = z.object({
    schoolSlug: z.string().min(1),
    leadUuid: z.string().min(1),
});
