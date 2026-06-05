import 'server-only';

import { queryRequired } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import {
    practicalExamAttemptListResponseSchema,
    type PracticalExamAttemptListResponse,
} from './schemas';

export const getSchoolPracticalExamAttempts = async (
    schoolUuid: string,
): Promise<PracticalExamAttemptListResponse> => {
    return queryRequired(
        schoolsApiPaths.membershipPracticalExamAttempts.format({ schoolUuid }),
        practicalExamAttemptListResponseSchema,
        {
            params: {
                limit: 12,
                offset: 0,
            },
        },
    );
};
