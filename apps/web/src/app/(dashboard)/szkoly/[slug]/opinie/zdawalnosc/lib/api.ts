import 'server-only';

import { queryRequired } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import {
    practicalExamAttemptListResponseSchema,
    type PracticalExamAttemptListResponse,
} from './schemas';
import type { SchoolPracticalExamAttemptParams } from './types';

export const getSchoolPracticalExamAttempts = async (
    schoolSlug: string,
    { limit, offset }: SchoolPracticalExamAttemptParams,
): Promise<PracticalExamAttemptListResponse> => {
    return queryRequired(
        schoolsApiPaths.membershipPracticalExamAttempts.format({ schoolSlug }),
        practicalExamAttemptListResponseSchema,
        {
            params: {
                limit,
                offset,
            },
        },
    );
};
