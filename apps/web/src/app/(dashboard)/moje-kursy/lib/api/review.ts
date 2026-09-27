import 'server-only';

import { api } from '@/server';
import { myCoursesApiPaths } from '@/server/api-paths/my-courses';
import { readMutation } from '@/server/read-mutation';

import { rawCourseReviewSchema, type CourseReview } from '../schemas';

export interface CourseReviewCreateInput {
    rating: number;
    comment: string;
}

export interface CourseReviewMutationResult {
    review: CourseReview | null;
    errorMessage?: string;
}

const REVIEW_CREATE_ERROR_MESSAGE = 'Nie udało się dodać opinii.';

export const createMyCourseReview = async (
    courseUuid: string,
    input: CourseReviewCreateInput,
): Promise<CourseReviewMutationResult> => {
    const payload: Record<string, unknown> = {
        rating: input.rating,
        comment: input.comment,
    };

    const response = await api.post(
        myCoursesApiPaths.review.format({ courseUuid }),
        payload,
    );

    return readMutation(response, {
        key: 'review',
        parse: (raw) => rawCourseReviewSchema.parse(raw),
        fallbackMessage: REVIEW_CREATE_ERROR_MESSAGE,
        failureCode: 'MY_COURSE_REVIEW_CREATE_FAILED',
    });
};
