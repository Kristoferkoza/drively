import 'server-only';

import { api, query, queryRequired } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import { readMutation, type MutationResult } from '@/server/read-mutation';

import {
    rawSchoolChatMessageSchema,
    rawSchoolChatThreadsResponseSchema,
    rawSchoolStudentChatPayloadSchema,
    type SchoolChatMessage,
    type SchoolChatThread,
    type SchoolStudentChatPayload,
    type SendSchoolChatMessage,
} from './schemas';

export const getSchoolChatThreads = async (
    schoolSlug: string,
): Promise<SchoolChatThread[]> => {
    const response = await queryRequired(
        schoolsApiPaths.chatThreads.format({ schoolSlug }),
        rawSchoolChatThreadsResponseSchema,
    );
    return response.threads;
};

export const getSchoolStudentChat = async (
    schoolSlug: string,
    enrollmentUuid: string,
): Promise<SchoolStudentChatPayload | null> => {
    return query(
        schoolsApiPaths.studentChat.format({ schoolSlug, enrollmentUuid }),
        rawSchoolStudentChatPayloadSchema,
        { nullableStatuses: [404] },
    );
};

export interface SchoolChatMessageMutationResult {
    message: SchoolChatMessage | null;
    errorMessage?: string;
}

const CHAT_MESSAGE_SEND_ERROR_MESSAGE = 'Nie udało się wysłać wiadomości.';

export const sendSchoolChatMessage = async (
    input: SendSchoolChatMessage,
): Promise<SchoolChatMessageMutationResult> => {
    const response = await api.post(
        schoolsApiPaths.studentChatMessages.format({
            schoolSlug: input.schoolSlug,
            enrollmentUuid: input.enrollmentUuid,
        }),
        { body: input.body },
    );

    return readMutation(response, {
        key: 'message',
        parse: (raw) => rawSchoolChatMessageSchema.parse(raw),
        fallbackMessage: CHAT_MESSAGE_SEND_ERROR_MESSAGE,
        failureCode: 'SCHOOL_CHAT_MESSAGE_SEND_FAILED',
    });
};

export const markSchoolChatRead = async (
    schoolSlug: string,
    enrollmentUuid: string,
): Promise<MutationResult<'read'>> => {
    const response = await api.post(
        schoolsApiPaths.studentChatRead.format({ schoolSlug, enrollmentUuid }),
    );
    return readMutation(response, {
        key: 'read',
        fallbackMessage:
            'Nie udało się oznaczyć wiadomości jako przeczytanych.',
        failureCode: 'SCHOOL_CHAT_READ_FAILED',
    });
};
