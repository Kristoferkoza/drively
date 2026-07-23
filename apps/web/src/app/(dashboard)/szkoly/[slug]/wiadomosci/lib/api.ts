import 'server-only';

import { parseApiErrorMessage } from '@/lib/api-errors';
import { api, query, queryRequired } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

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

    if (
        response.status === 400 ||
        response.status === 403 ||
        response.status === 404
    ) {
        return {
            message: null,
            errorMessage: await parseApiErrorMessage(
                response,
                CHAT_MESSAGE_SEND_ERROR_MESSAGE,
            ),
        };
    }
    if (!response.ok) {
        throw new Error('SCHOOL_CHAT_MESSAGE_SEND_FAILED');
    }

    const raw = await response.json();
    return { message: rawSchoolChatMessageSchema.parse(raw) };
};

export const markSchoolChatRead = async (
    schoolSlug: string,
    enrollmentUuid: string,
): Promise<boolean> => {
    const response = await api.post(
        schoolsApiPaths.studentChatRead.format({ schoolSlug, enrollmentUuid }),
    );
    return response.ok;
};
