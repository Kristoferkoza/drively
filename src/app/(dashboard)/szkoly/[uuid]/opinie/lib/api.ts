import 'server-only';

import { queryRequired, type QueryParams } from '@/server';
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
    return queryRequired(
        schoolsApiPaths.membershipReviews.format({ schoolUuid }),
        schoolReviewsResponseSchema,
        { params: buildReviewListParams(params) },
    );
};
