import 'server-only';

import { queryRequired } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import {
    schoolReviewsResponseSchema,
    type SchoolReviewsResponse,
} from './schemas';
import type { SchoolReviewsParams } from './types';

export const getSchoolReviews = async (
    schoolSlug: string,
    params: SchoolReviewsParams,
): Promise<SchoolReviewsResponse> => {
    return queryRequired(
        schoolsApiPaths.membershipReviews.format({ schoolSlug }),
        schoolReviewsResponseSchema,
        { params },
    );
};
