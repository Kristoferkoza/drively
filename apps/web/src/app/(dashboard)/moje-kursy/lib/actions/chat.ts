'use server';

import {
    createMutationAction,
    runMutationAction,
    type ValidationResult,
} from '@/lib/actions';
import { getStringValue } from '@/lib/forms/form-data';
import { toValidationResult } from '@/lib/forms/to-validation-result';
import type { FormState } from '@/types/form-state';

import { markMyCourseChatRead, sendMyCourseChatMessage } from '../api/chat';
import { COURSE_PATHS } from '../course-paths';
import {
    sendMyCourseChatMessageSchema,
    type SendMyCourseChatMessage,
} from '../schemas';

const CHAT_MESSAGE_SEND_ERROR_MESSAGE = 'Nie udało się wysłać wiadomości.';

const CHAT_MESSAGE_INVALID_MESSAGE = 'Wiadomość nie może być pusta.';

const getSendChatMessageInput = (
    formData: FormData,
): ValidationResult<SendMyCourseChatMessage> => {
    const parsed = sendMyCourseChatMessageSchema.safeParse({
        courseUuid: getStringValue(formData, 'courseUuid'),
        body: getStringValue(formData, 'body'),
    });

    return toValidationResult(parsed, CHAT_MESSAGE_INVALID_MESSAGE);
};

export const sendMyCourseChatMessageAction = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: getSendChatMessageInput,
        mutate: sendMyCourseChatMessage,
        isSuccess: (result) => Boolean(result.message),
        failure: ({ result }) => ({
            success: false,
            message: result.errorMessage ?? CHAT_MESSAGE_SEND_ERROR_MESSAGE,
        }),
        revalidate: ({ input }) => COURSE_PATHS(input.courseUuid),
        success: () => ({
            success: true,
            message: 'Wysłano.',
        }),
        invalidMessage: CHAT_MESSAGE_INVALID_MESSAGE,
        errorMessage: CHAT_MESSAGE_SEND_ERROR_MESSAGE,
        logLabel: 'sendMyCourseChatMessageAction',
    });

    return mutation(_prev, formData);
};

export const markMyCourseChatReadAction = async (
    courseUuid: string,
): Promise<FormState> => {
    return runMutationAction({
        mutate: () => markMyCourseChatRead(courseUuid),
        isSuccess: (result) => Boolean(result.read),
        revalidate: () => COURSE_PATHS(courseUuid),
        success: () => ({ success: true }),
        errorMessage: 'Nie udało się oznaczyć wiadomości jako przeczytanych.',
        logLabel: 'markMyCourseChatReadAction',
    });
};
