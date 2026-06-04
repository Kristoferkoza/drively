import 'server-only';

import { api, type QueryParams } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import {
    schoolReviewsResponseSchema,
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
        schoolsApiPaths.membershipReviews.format({ schoolUuid }),
        buildReviewListParams(params),
    );

    if (!response.ok) {
        throw new Error('SCHOOL_REVIEWS_FETCH_FAILED');
    }

    const raw = await response.json();
    return schoolReviewsResponseSchema.parse(raw);
};
