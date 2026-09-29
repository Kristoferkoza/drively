'use server';

import { createMutationAction, type ValidationResult } from '@/lib/actions';
import { getStringValue } from '@/lib/forms/form-data';
import { toValidationResult } from '@/lib/forms/to-validation-result';
import type { FormState } from '@/types/form-state';

import { createMyCourseReview } from '../api/review';
import { COURSE_PATHS } from '../course-paths';
import {
    createMyCourseReviewSchema,
    type CreateMyCourseReview,
} from '../schemas';

const REVIEW_CREATE_ERROR_MESSAGE = 'Nie udało się dodać opinii.';

const getReviewInput = (
    formData: FormData,
): ValidationResult<CreateMyCourseReview> => {
    const parsed = createMyCourseReviewSchema.safeParse({
        rating: getStringValue(formData, 'rating'),
        comment: getStringValue(formData, 'comment'),
    });

    return toValidationResult(parsed);
};

export const createMyCourseReviewAction = async (
    courseUuid: string,
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: getReviewInput,
        mutate: (input) => createMyCourseReview(courseUuid, input),
        isSuccess: (result) => Boolean(result.review),
        failure: ({ result }) => ({
            success: false,
            message: result.errorMessage ?? REVIEW_CREATE_ERROR_MESSAGE,
        }),
        revalidate: () => COURSE_PATHS(courseUuid),
        success: () => ({
            success: true,
            message: 'Dziękujemy, opinia została dodana.',
        }),
        invalidMessage: 'Wybierz ocenę od 1 do 5.',
        errorMessage: REVIEW_CREATE_ERROR_MESSAGE,
        logLabel: 'createMyCourseReviewAction',
    });

    return mutation(_prev, formData);
};
