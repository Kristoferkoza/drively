'use server';

import {
    createReportMutationAction,
    type ValidationResult,
} from '@/lib/actions';
import { getStringValue } from '@/lib/forms/form-data';
import { toValidationResult } from '@/lib/forms/to-validation-result';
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
        reason: getStringValue(formData, 'reason'),
        note: getStringValue(formData, 'note'),
    });

    return toValidationResult(parsed, REPORT_INVALID_MESSAGE);
};

export const reportSchoolReviewAction = async (
    reviewUuid: string,
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createReportMutationAction({
        parse: getReportInput,
        mutate: (input) => reportSchoolReview(reviewUuid, input),
        successMessage: REPORT_SUCCESS_MESSAGE,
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
    const mutation = createReportMutationAction({
        parse: getReportInput,
        mutate: (input) =>
            reportMyCourseChatMessage(courseUuid, messageUuid, input),
        successMessage: REPORT_SUCCESS_MESSAGE,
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
    const mutation = createReportMutationAction({
        parse: getReportInput,
        mutate: (input) =>
            reportSchoolChatMessage(
                schoolSlug,
                enrollmentUuid,
                messageUuid,
                input,
            ),
        successMessage: REPORT_SUCCESS_MESSAGE,
        invalidMessage: REPORT_INVALID_MESSAGE,
        errorMessage: REPORT_ERROR_MESSAGE,
        logLabel: 'reportSchoolChatMessageAction',
    });

    return mutation(_prev, formData);
};
