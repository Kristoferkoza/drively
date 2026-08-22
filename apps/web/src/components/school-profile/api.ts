import 'server-only';

import type { PublicSchoolReviewsParams } from '@/components/school-profile/reviews-params';

import { query } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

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

export const getPublicSchoolReviews = async (
    uuid: string,
    params: PublicSchoolReviewsParams,
): Promise<PublicReviewsResponse | null> => {
    return query(
        schoolsApiPaths.publicSchoolReviews.format({ schoolUuid: uuid }),
        publicReviewsResponseSchema,
        {
            params,
            nullableStatuses: [401, 403, 404],
        },
    );
};
