import { z } from 'zod';

import { createRawSchema, dateTimeSchema } from '@/lib/schemas/transforms';

// Who wrote a chat message: the learner on the course, or somebody on the school's staff.
const chatSenderRoleSchema = z.enum(['student', 'staff']);

// The learner's course chat and the school's thread read the same payload.
const chatMessageSchema = z.object({
    uuid: z.uuid(),
    body: z.string(),
    senderName: z.string(),
    senderRole: chatSenderRoleSchema,
    isOwn: z.boolean(),
    createdAt: dateTimeSchema,
});

const chatThreadSchema = z.object({
    messages: z.array(chatMessageSchema),
    unreadCount: z.number().int().min(0),
    canSend: z.boolean(),
    courseLabel: z.string(),
    category: z.string(),
    schoolName: z.string(),
    studentName: z.string(),
});

// The school's side of the same thread, with what only staff are told.
const schoolStudentChatSchema = chatThreadSchema.extend({
    studentAccountActivated: z.boolean(),
});

export const rawChatMessageSchema = createRawSchema(chatMessageSchema);
export const rawChatThreadSchema = createRawSchema(chatThreadSchema);
export const rawSchoolStudentChatSchema = createRawSchema(
    schoolStudentChatSchema,
);

export type ChatMessage = z.output<typeof chatMessageSchema>;
export type ChatThread = z.output<typeof chatThreadSchema>;
export type SchoolStudentChat = z.output<typeof schoolStudentChatSchema>;
