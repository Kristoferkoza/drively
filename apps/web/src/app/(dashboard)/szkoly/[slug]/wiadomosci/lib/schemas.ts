import { z } from 'zod';

import { createRawSchema, schoolSlugSchema } from '@/lib/schemas/transforms';

const schoolChatThreadSchema = z.object({
    enrollmentUuid: z.uuid(),
    studentName: z.string(),
    courseLabel: z.string(),
    category: z.string(),
    lastMessageBody: z.string().nullable(),
    lastMessageAt: z.coerce.date(),
    lastMessageIsOwn: z.boolean(),
    unreadCount: z.number().int().min(0),
    // The learner wrote last; the backend decides it and reading does not clear it.
    awaitingReply: z.boolean(),
});

const schoolChatThreadsResponseSchema = z.object({
    threads: z.array(schoolChatThreadSchema),
});

export const rawSchoolChatThreadsResponseSchema = createRawSchema(
    schoolChatThreadsResponseSchema,
);

export const sendSchoolChatMessageSchema = z.object({
    schoolSlug: schoolSlugSchema,
    enrollmentUuid: z.uuid(),
    body: z
        .string()
        .trim()
        .min(1, 'Wiadomość nie może być pusta.')
        .max(2000, 'Wiadomość może mieć najwyżej 2000 znaków.'),
});

export type SchoolChatThread = z.output<typeof schoolChatThreadSchema>;
export type SendSchoolChatMessage = z.output<
    typeof sendSchoolChatMessageSchema
>;
