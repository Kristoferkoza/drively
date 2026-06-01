import 'server-only';

import { query, type QueryParams } from '@/server';

import {
    publicReviewsResponseSchema,
    rawDrivingSchoolDetailsSchema,
    type DrivingSchoolDetails,
    type PublicReviewsResponse,
} from './schemas';
import type { PublicSchoolReviewsParams } from '../opinie/lib/types';

export const getSchoolDetails = async (
    uuid: string,
): Promise<DrivingSchoolDetails | null> => {
    return query(
        `/api/v1/schools/public/${uuid}/`,
        rawDrivingSchoolDetailsSchema,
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
        `/api/v1/schools/public/${uuid}/reviews/`,
        publicReviewsResponseSchema,
        { params: buildPublicReviewListParams(params) },
    );
};
