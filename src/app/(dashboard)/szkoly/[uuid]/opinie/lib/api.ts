import 'server-only';

import { api, type QueryParams } from '@/server';

import {
    practicalExamAttemptListResponseSchema,
    schoolReviewsResponseSchema,
    type PracticalExamAttemptListResponse,
    type SchoolReviewsResponse,
} from './schemas';
import type { SchoolReviewsParams } from './types';

const buildReviewListParams = ({
    search,
    status,
    rating,
    category,
    sortBy,
    limit,
    offset,
}: SchoolReviewsParams): QueryParams => ({
    search,
    status,
    rating,
    category,
    sortBy,
    limit,
    offset,
});

export const getSchoolReviews = async (
    schoolUuid: string,
    params: SchoolReviewsParams,
): Promise<SchoolReviewsResponse> => {
    const response = await api.get(
        `/api/v1/schools/memberships/${schoolUuid}/reviews/`,
        buildReviewListParams(params),
    );

    if (!response.ok) {
        throw new Error('SCHOOL_REVIEWS_FETCH_FAILED');
    }

    const raw = await response.json();
    return schoolReviewsResponseSchema.parse(raw);
};

export const getSchoolPracticalExamAttempts = async (
    schoolUuid: string,
): Promise<PracticalExamAttemptListResponse> => {
    const response = await api.get(
        `/api/v1/schools/memberships/${schoolUuid}/practical-exam-attempts/`,
        {
            limit: 12,
            offset: 0,
        },
    );

    if (!response.ok) {
        throw new Error('SCHOOL_PRACTICAL_EXAM_ATTEMPTS_FETCH_FAILED');
    }

    const raw = await response.json();
    return practicalExamAttemptListResponseSchema.parse(raw);
};
