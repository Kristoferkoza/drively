import 'server-only';

import { api, type QueryParams } from '@/server';

import {
    schoolReviewSchema,
    schoolReviewsResponseSchema,
    type SchoolReview,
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

export const updateSchoolReviewVisibilityService = async (
    schoolUuid: string,
    reviewUuid: string,
    isPublic: boolean,
): Promise<SchoolReview | null> => {
    const response = await api.patch(
        `/api/v1/schools/memberships/${schoolUuid}/reviews/${reviewUuid}/`,
        { isPublic },
    );

    if (response.status === 403 || response.status === 404) return null;
    if (!response.ok) {
        throw new Error('SCHOOL_REVIEW_VISIBILITY_UPDATE_FAILED');
    }

    const raw = await response.json();
    return schoolReviewSchema.parse(raw);
};
