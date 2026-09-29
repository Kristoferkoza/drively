'use server';

import { createMutationAction, type ValidationResult } from '@/lib/actions';
import { getStringValue } from '@/lib/forms/form-data';
import { toValidationResult } from '@/lib/forms/to-validation-result';
import type { FormState } from '@/types/form-state';

import {
    createMyCourseStateExam,
    recordMyCourseTheoryResult,
} from '../api/exams';
import { COURSE_PATHS } from '../course-paths';
import {
    createMyCourseStateExamSchema,
    recordMyCourseTheoryResultSchema,
    type CreateMyCourseStateExam,
    type RecordMyCourseTheoryResult,
} from '../schemas';

const INVALID_DATA_MESSAGE = 'Nieprawidłowe dane egzaminu.';

const UNEXPECTED_ERROR_MESSAGE = 'Nie udało się zapisać egzaminu.';

const getStateExamInput = (
    formData: FormData,
): ValidationResult<CreateMyCourseStateExam> => {
    const parsed = createMyCourseStateExamSchema.safeParse({
        examType: getStringValue(formData, 'examType'),
        scheduledDate: getStringValue(formData, 'scheduledDate'),
        scheduledTime: getStringValue(formData, 'scheduledTime'),
        resultNote: getStringValue(formData, 'resultNote'),
    });

    return toValidationResult(parsed);
};

const RESULT_ERROR_MESSAGE = 'Nie udało się zapisać wyniku egzaminu.';

const getTheoryResultInput = (
    formData: FormData,
): ValidationResult<RecordMyCourseTheoryResult> => {
    const parsed = recordMyCourseTheoryResultSchema.safeParse({
        examUuid: getStringValue(formData, 'examUuid'),
        result: getStringValue(formData, 'result'),
        expectedUpdatedAt: getStringValue(formData, 'expectedUpdatedAt'),
    });

    return toValidationResult(parsed);
};

export const recordMyCourseTheoryResultAction = async (
    courseUuid: string,
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: getTheoryResultInput,
        mutate: (input) => recordMyCourseTheoryResult(courseUuid, input),
        isSuccess: (result) => Boolean(result.exam),
        revalidate: () => COURSE_PATHS(courseUuid),
        success: ({ input }) => ({
            success: true,
            message:
                input.result === 'PASSED'
                    ? 'Zapisano: egzamin teoretyczny zdany.'
                    : 'Zapisano: egzamin teoretyczny niezdany.',
        }),
        failure: ({ result }) => ({
            success: false,
            message: result.errorMessage ?? RESULT_ERROR_MESSAGE,
        }),
        invalidMessage: INVALID_DATA_MESSAGE,
        errorMessage: RESULT_ERROR_MESSAGE,
        logLabel: 'recordMyCourseTheoryResultAction',
    });

    return mutation(_prev, formData);
};

export const createMyCourseStateExamAction = async (
    courseUuid: string,
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: getStateExamInput,
        mutate: (input) =>
            createMyCourseStateExam(courseUuid, {
                examKind: 'STATE',
                examType: input.examType,
                status: 'SCHEDULED',
                scheduledAt: input.scheduledAt,
                resultNote: input.resultNote,
            }),
        isSuccess: (result) => Boolean(result.exam),
        revalidate: () => COURSE_PATHS(courseUuid),
        success: () => ({
            success: true,
            message: 'Termin egzaminu WORD został zapisany.',
        }),
        failure: ({ result }) => ({
            success: false,
            message: result.errorMessage ?? UNEXPECTED_ERROR_MESSAGE,
        }),
        invalidMessage: INVALID_DATA_MESSAGE,
        errorMessage: UNEXPECTED_ERROR_MESSAGE,
        logLabel: 'createMyCourseStateExamAction',
    });

    return mutation(_prev, formData);
};
