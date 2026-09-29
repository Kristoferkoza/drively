'use server';

import {
    createMutationAction,
    runMutationAction,
    type ValidationResult,
} from '@/lib/actions';
import { getStringValue } from '@/lib/forms/form-data';
import { toValidationResult } from '@/lib/forms/to-validation-result';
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
        schoolSlug: getStringValue(formData, 'schoolSlug'),
        enrollmentUuid: getStringValue(formData, 'enrollmentUuid'),
        body: getStringValue(formData, 'body'),
    });

    return toValidationResult(parsed, CHAT_MESSAGE_INVALID_MESSAGE);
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
