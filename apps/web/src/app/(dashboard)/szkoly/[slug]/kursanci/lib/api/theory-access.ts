import 'server-only';

import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import { readMutation, type MutationResult } from '@/server/read-mutation';

import type { StudentTheoryAccessInput } from '../schemas/enrollment';

export const grantSchoolStudentTheoryAccess = async (
    input: StudentTheoryAccessInput,
): Promise<MutationResult<'granted'>> => {
    const response = await api.post(
        schoolsApiPaths.membershipStudentTheoryAccess.format({
            schoolSlug: input.schoolSlug,
            courseUuid: input.courseUuid,
        }),
        {
            // The form collects a day; access runs to the end of it, not to
            // midnight at its start, or a grant "until the 30th" would expire
            // before the learner opens the app on the 30th.
            expiresAt: `${input.expiresAt}T23:59:59`,
            reason: input.reason,
        },
    );

    return readMutation(response, {
        key: 'granted',
        fallbackMessage: 'Nie udało się otworzyć dostępu.',
        failureCode: 'SCHOOL_STUDENT_THEORY_ACCESS_GRANT_FAILED',
    });
};

export const revokeSchoolStudentTheoryAccess = async (input: {
    schoolSlug: string;
    courseUuid: string;
}): Promise<MutationResult<'revokedCount', number>> => {
    const response = await api.del(
        schoolsApiPaths.membershipStudentTheoryAccess.format({
            schoolSlug: input.schoolSlug,
            courseUuid: input.courseUuid,
        }),
    );

    // The count decides which sentence the panel shows: taking nothing back is
    // a different answer from taking something back, and both are successes.
    return readMutation(response, {
        key: 'revokedCount',
        parse: (body) => {
            const count =
                typeof body === 'object' &&
                body !== null &&
                'revokedCount' in body
                    ? Number(body.revokedCount)
                    : 0;
            return Number.isFinite(count) ? count : 0;
        },
        fallbackMessage: 'Nie udało się cofnąć dostępu.',
        failureCode: 'SCHOOL_STUDENT_THEORY_ACCESS_REVOKE_FAILED',
    });
};
