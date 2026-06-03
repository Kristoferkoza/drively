import 'server-only';

import { api } from '@/server';

import {
    practicalExamAttemptListResponseSchema,
    type PracticalExamAttemptListResponse,
} from './schemas';

export const getSchoolPracticalExamAttempts = async (
    schoolUuid: string,
): Promise<PracticalExamAttemptListResponse> => {
    const response = await api.get(
        `/api/v1/schools/memberships/${schoolUuid}/practical-exam-attempts/`,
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
