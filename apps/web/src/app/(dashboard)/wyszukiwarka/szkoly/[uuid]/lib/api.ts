import 'server-only';

import { query, type QueryParams } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import type { PublicSchoolReviewsParams } from '../opinie/lib/types';
import {
    publicReviewsResponseSchema,
    rawDrivingSchoolDetailsSchema,
    type DrivingSchoolDetails,
    type PublicReviewsResponse,
} from './schemas';

export const getSchoolDetails = async (
    uuid: string,
): Promise<DrivingSchoolDetails | null> => {
    return query(
        schoolsApiPaths.publicSchool.format({ schoolUuid: uuid }),
        rawDrivingSchoolDetailsSchema,
        { nullableStatuses: [401, 403, 404] },
    );
};

const buildPublicReviewListParams = ({
    search,
    rating,
    category,
    sortBy,
    limit,
    offset,
}: PublicSchoolReviewsParams): QueryParams => ({
    search,
    rating,
    category,
    sortBy,
    limit,
    offset,
});

export const getPublicSchoolReviews = async (
    uuid: string,
    params: PublicSchoolReviewsParams,
): Promise<PublicReviewsResponse | null> => {
    return query(
        schoolsApiPaths.publicSchoolReviews.format({ schoolUuid: uuid }),
        publicReviewsResponseSchema,
        {
            params: buildPublicReviewListParams(params),
            nullableStatuses: [401, 403, 404],
        },
    );
};
