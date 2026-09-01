import { z } from 'zod';

import { apiFetch, fetchValidated } from '@/lib/api/client';

/**
 * One conversation, from the school's side.
 *
 * `unreadCount` and `lastMessageIsOwn` are what turn a list of names into a
 * queue: a thread whose last word is the school's is waiting on the learner,
 * and one with unread messages is waiting on the school. Without them the
 * screen would be an address book.
 */
const threadSchema = z.object({
    enrollmentUuid: z.string(),
    studentName: z.string(),
    courseLabel: z.string().default(''),
    category: z.string(),
    lastMessageBody: z.string().nullable(),
    lastMessageAt: z.string(),
    lastMessageIsOwn: z.boolean(),
    unreadCount: z.number().int(),
});

const threadListSchema = z.object({ threads: z.array(threadSchema) });

export type ChatThread = z.infer<typeof threadSchema>;

export function fetchSchoolChatThreads(
    schoolUuid: string,
): Promise<ChatThread[]> {
    return fetchValidated(
        threadListSchema,
        `/api/v1/schools/memberships/${schoolUuid}/chat/threads/`,
    ).then((page) => page.threads);
}

const messageSchema = z.object({
    uuid: z.string(),
    body: z.string(),
    senderName: z.string(),
    senderRole: z.enum(['student', 'staff']),
    createdAt: z.string(),
});

/**
 * The thread as the staff endpoint actually answers it.
 *
 * `studentName` and `category` ride along with the messages, so the screen's
 * header names the learner and their licence category without a second request
 * and without borrowing the thread list's cache, which is empty on a deep link,
 * after a restart, or once the entry has aged out of `gcTime`. This schema used
 * to pick `messages` alone and Zod stripped the rest, which is why the header
 * went looking for the same two facts somewhere else. The remaining fields the
 * endpoint sends are deliberately still not picked up: nothing here reads them.
 */
const conversationSchema = z.object({
    messages: z.array(messageSchema),
    studentName: z.string(),
    category: z.string(),
});

export type ChatMessage = z.infer<typeof messageSchema>;

type Conversation = z.infer<typeof conversationSchema>;

const base = (schoolUuid: string, enrollmentUuid: string) =>
    `/api/v1/schools/memberships/${schoolUuid}/students/${enrollmentUuid}/chat/`;

export function fetchSchoolConversation(
    schoolUuid: string,
    enrollmentUuid: string,
): Promise<Conversation> {
    return fetchValidated(conversationSchema, base(schoolUuid, enrollmentUuid));
}

export function sendSchoolMessage(
    schoolUuid: string,
    enrollmentUuid: string,
    body: string,
): Promise<unknown> {
    return apiFetch(`${base(schoolUuid, enrollmentUuid)}messages/`, {
        method: 'POST',
        body: { body },
    });
}

/**
 * Marks the thread read.
 *
 * Called when the conversation opens, not when a message arrives: the unread
 * count is about what this member has looked at, and firing it on receipt would
 * clear a badge nobody saw.
 */
export function markConversationRead(
    schoolUuid: string,
    enrollmentUuid: string,
): Promise<unknown> {
    return apiFetch(`${base(schoolUuid, enrollmentUuid)}read/`, {
        method: 'POST',
        body: {},
    });
}
