'use server';

import { createMutationAction, type ValidationResult } from '@/lib/actions';
import type { FormState } from '@/types/form-state';

import {
    reportMyCourseChatMessage,
    reportSchoolChatMessage,
    reportSchoolReview,
} from './api';
import { createContentReportSchema, type CreateContentReport } from './schemas';

const REPORT_ERROR_MESSAGE = 'Nie udało się wysłać zgłoszenia.';
const REPORT_INVALID_MESSAGE = 'Wybierz powód zgłoszenia.';
const REPORT_SUCCESS_MESSAGE = 'Zgłoszenie zostało wysłane. Dziękujemy.';

const getReportInput = (
    formData: FormData,
): ValidationResult<CreateContentReport> => {
    const parsed = createContentReportSchema.safeParse({
        reason: String(formData.get('reason') ?? ''),
        note: String(formData.get('note') ?? ''),
    });

    if (!parsed.success) {
        return {
            success: false,
            message: parsed.error.issues[0]?.message ?? REPORT_INVALID_MESSAGE,
        };
    }

    return { success: true, data: parsed.data };
};

// A report never changes what the reporter themselves sees (the target keeps
// showing, only a moderator's queue changes later), so none of these actions
// revalidate a path.
export const reportSchoolReviewAction = async (
    reviewUuid: string,
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: getReportInput,
        mutate: (input) => reportSchoolReview(reviewUuid, input),
        isSuccess: (result) => Boolean(result.report),
        failure: ({ result }) => ({
            success: false,
            message: result.errorMessage ?? REPORT_ERROR_MESSAGE,
        }),
        success: () => ({ success: true, message: REPORT_SUCCESS_MESSAGE }),
        invalidMessage: REPORT_INVALID_MESSAGE,
        errorMessage: REPORT_ERROR_MESSAGE,
        logLabel: 'reportSchoolReviewAction',
    });

    return mutation(_prev, formData);
};

export const reportMyCourseChatMessageAction = async (
    courseUuid: string,
    messageUuid: string,
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: getReportInput,
        mutate: (input) =>
            reportMyCourseChatMessage(courseUuid, messageUuid, input),
        isSuccess: (result) => Boolean(result.report),
        failure: ({ result }) => ({
            success: false,
            message: result.errorMessage ?? REPORT_ERROR_MESSAGE,
        }),
        success: () => ({ success: true, message: REPORT_SUCCESS_MESSAGE }),
        invalidMessage: REPORT_INVALID_MESSAGE,
        errorMessage: REPORT_ERROR_MESSAGE,
        logLabel: 'reportMyCourseChatMessageAction',
    });

    return mutation(_prev, formData);
};

export const reportSchoolChatMessageAction = async (
    schoolSlug: string,
    enrollmentUuid: string,
    messageUuid: string,
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: getReportInput,
        mutate: (input) =>
            reportSchoolChatMessage(
                schoolSlug,
                enrollmentUuid,
                messageUuid,
                input,
            ),
        isSuccess: (result) => Boolean(result.report),
        failure: ({ result }) => ({
            success: false,
            message: result.errorMessage ?? REPORT_ERROR_MESSAGE,
        }),
        success: () => ({ success: true, message: REPORT_SUCCESS_MESSAGE }),
        invalidMessage: REPORT_INVALID_MESSAGE,
        errorMessage: REPORT_ERROR_MESSAGE,
        logLabel: 'reportSchoolChatMessageAction',
    });

    return mutation(_prev, formData);
};
