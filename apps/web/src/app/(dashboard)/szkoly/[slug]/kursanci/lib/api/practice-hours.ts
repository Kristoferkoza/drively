import 'server-only';

import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import { readMutation, type MutationResult } from '@/server/read-mutation';

import type { PracticeHoursPayload } from '../schemas/practice-hours';

export const addSchoolStudentPracticeHours = async (
    schoolSlug: string,
    courseUuid: string,
    payload: PracticeHoursPayload,
): Promise<MutationResult<'saved'>> => {
    const response = await api.post(
        schoolsApiPaths.membershipStudentSection.format({
            schoolSlug,
            courseUuid,
            section: 'practice-hours',
        }),
        payload,
    );

    return readMutation(response, {
        key: 'saved',
        fallbackMessage: 'Nie udało się dodać godzin jazd.',
        failureCode: 'SCHOOL_STUDENT_PRACTICE_HOURS_ADD_FAILED',
    });
};
