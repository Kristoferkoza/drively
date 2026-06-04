import 'server-only';

import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import {
    practicalExamAttemptListResponseSchema,
    type PracticalExamAttemptListResponse,
} from './schemas';

export const getSchoolPracticalExamAttempts = async (
    schoolUuid: string,
): Promise<PracticalExamAttemptListResponse> => {
    const response = await api.get(
        schoolsApiPaths.membershipPracticalExamAttempts.format({ schoolUuid }),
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
