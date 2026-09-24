'use server';

import {
    createMutationAction,
    runMutationAction,
    type ValidationResult,
} from '@/lib/actions';
import { schoolRoutes } from '@/lib/routes';
import type { FormState } from '@/types/form-state';

import { markSchoolChatRead, sendSchoolChatMessage } from './api';
import {
    sendSchoolChatMessageSchema,
    type SendSchoolChatMessage,
} from './schemas';

const CHAT_MESSAGE_SEND_ERROR_MESSAGE = 'Nie udało się wysłać wiadomości.';
const CHAT_MESSAGE_INVALID_MESSAGE = 'Wiadomość nie może być pusta.';

const MESSAGES_PATHS = (schoolSlug: string, enrollmentUuid: string) => [
    schoolRoutes.messages.format({ schoolSlug }),
    schoolRoutes.messageThread.format({ schoolSlug, enrollmentUuid }),
];

const getSendChatMessageInput = (
    formData: FormData,
): ValidationResult<SendSchoolChatMessage> => {
    const parsed = sendSchoolChatMessageSchema.safeParse({
        schoolSlug: String(formData.get('schoolSlug') ?? ''),
        enrollmentUuid: String(formData.get('enrollmentUuid') ?? ''),
        body: String(formData.get('body') ?? ''),
    });

    if (!parsed.success) {
        return {
            success: false,
            message:
                parsed.error.issues[0]?.message ?? CHAT_MESSAGE_INVALID_MESSAGE,
        };
    }

    return { success: true, data: parsed.data };
};

export const sendSchoolChatMessageAction = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: getSendChatMessageInput,
        mutate: sendSchoolChatMessage,
        isSuccess: (result) => Boolean(result.message),
        failure: ({ result }) => ({
            success: false,
            message: result.errorMessage ?? CHAT_MESSAGE_SEND_ERROR_MESSAGE,
        }),
        revalidate: ({ input }) =>
            MESSAGES_PATHS(input.schoolSlug, input.enrollmentUuid),
        success: () => ({
            success: true,
            message: 'Wysłano.',
        }),
        invalidMessage: CHAT_MESSAGE_INVALID_MESSAGE,
        errorMessage: CHAT_MESSAGE_SEND_ERROR_MESSAGE,
        logLabel: 'sendSchoolChatMessageAction',
    });

    return mutation(_prev, formData);
};

export const markSchoolChatReadAction = async (
    schoolSlug: string,
    enrollmentUuid: string,
): Promise<FormState> => {
    return runMutationAction({
        mutate: () => markSchoolChatRead(schoolSlug, enrollmentUuid),
        isSuccess: (result) => Boolean(result.read),
        revalidate: () => MESSAGES_PATHS(schoolSlug, enrollmentUuid),
        success: () => ({ success: true }),
        errorMessage: 'Nie udało się oznaczyć wiadomości jako przeczytanych.',
        logLabel: 'markSchoolChatReadAction',
    });
};
