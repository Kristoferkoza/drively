import { z } from 'zod';

import {
    createRawSchema,
    dateTimeSchema,
    schoolSlugSchema,
} from '@/lib/schemas/transforms';

export const schoolChatThreadSchema = z.object({
    enrollmentUuid: z.uuid(),
    studentName: z.string(),
    courseLabel: z.string(),
    category: z.string(),
    lastMessageBody: z.string().nullable(),
    lastMessageAt: z.coerce.date(),
    lastMessageIsOwn: z.boolean(),
    unreadCount: z.number().int().min(0),
});

export const schoolChatThreadsResponseSchema = z.object({
    threads: z.array(schoolChatThreadSchema),
});

export const rawSchoolChatThreadsResponseSchema = createRawSchema(
    schoolChatThreadsResponseSchema,
);

export const schoolChatSenderRoleSchema = z.enum(['student', 'staff']);

export const schoolChatMessageSchema = z.object({
    uuid: z.uuid(),
    body: z.string(),
    senderName: z.string(),
    senderRole: schoolChatSenderRoleSchema,
    isOwn: z.boolean(),
    createdAt: dateTimeSchema,
});

export const schoolStudentChatPayloadSchema = z.object({
    messages: z.array(schoolChatMessageSchema),
    unreadCount: z.number().int().min(0),
    canSend: z.boolean(),
    courseLabel: z.string(),
    category: z.string(),
    schoolName: z.string(),
    studentName: z.string(),
});

export const rawSchoolChatMessageSchema = createRawSchema(
    schoolChatMessageSchema,
);
export const rawSchoolStudentChatPayloadSchema = createRawSchema(
    schoolStudentChatPayloadSchema,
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
export type SchoolChatThreadsResponse = z.output<
    typeof schoolChatThreadsResponseSchema
>;
export type SchoolChatSenderRole = z.output<typeof schoolChatSenderRoleSchema>;
export type SchoolChatMessage = z.output<typeof schoolChatMessageSchema>;
export type SchoolStudentChatPayload = z.output<
    typeof schoolStudentChatPayloadSchema
>;
export type SendSchoolChatMessage = z.output<
    typeof sendSchoolChatMessageSchema
>;
