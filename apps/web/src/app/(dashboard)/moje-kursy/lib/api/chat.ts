import 'server-only';

import {
    rawChatMessageSchema,
    rawChatThreadSchema,
    type ChatMessage,
    type ChatThread,
} from '@/lib/chat/schemas';
import { api, queryRequired } from '@/server';
import { myCoursesApiPaths } from '@/server/api-paths/my-courses';
import { readMutation, type MutationResult } from '@/server/read-mutation';

import { type SendMyCourseChatMessage } from '../schemas';

export const getMyCourseChat = async (
    courseUuid: string,
): Promise<ChatThread> => {
    return queryRequired(
        myCoursesApiPaths.chat.format({ courseUuid }),
        rawChatThreadSchema,
    );
};

export interface MyCourseChatMessageMutationResult {
    message: ChatMessage | null;
    errorMessage?: string;
}

const CHAT_MESSAGE_SEND_ERROR_MESSAGE = 'Nie udało się wysłać wiadomości.';

export const sendMyCourseChatMessage = async (
    input: SendMyCourseChatMessage,
): Promise<MyCourseChatMessageMutationResult> => {
    const response = await api.post(
        myCoursesApiPaths.chatMessages.format({ courseUuid: input.courseUuid }),
        { body: input.body },
    );

    return readMutation(response, {
        key: 'message',
        parse: (raw) => rawChatMessageSchema.parse(raw),
        fallbackMessage: CHAT_MESSAGE_SEND_ERROR_MESSAGE,
        failureCode: 'MY_COURSE_CHAT_MESSAGE_SEND_FAILED',
    });
};

export const markMyCourseChatRead = async (
    courseUuid: string,
): Promise<MutationResult<'read'>> => {
    const response = await api.post(
        myCoursesApiPaths.chatRead.format({ courseUuid }),
    );
    return readMutation(response, {
        key: 'read',
        fallbackMessage:
            'Nie udało się oznaczyć wiadomości jako przeczytanych.',
        failureCode: 'MY_COURSE_CHAT_READ_FAILED',
    });
};
