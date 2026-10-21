'use server';

import { responseSucceeded, runMutationAction } from '@/lib/actions';
import { parseApiErrorMessage } from '@/lib/api-errors';
import { schoolRoutes } from '@/lib/routes';
import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import type { FormState } from '@/types/form-state';

// The whole set is sent, never a patch: a field left out would clear on the
// backend anyway, so an unset key never silently means leave it alone.
export const updateStaffCertificatesAction = async (
    schoolSlug: string,
    staffUuid: string,
    dates: {
        medicalExamValidUntil: string | null;
        psychologicalExamValidUntil: string | null;
        instructorLicenceValidUntil: string | null;
    },
    expectedUpdatedAt: string,
): Promise<FormState> =>
    runMutationAction({
        mutate: () =>
            api.patch(
                schoolsApiPaths.membershipStaffSection.format({
                    schoolSlug,
                    staffUuid,
                    section: 'certificates',
                }),
                { ...dates, expectedUpdatedAt },
            ),
        isSuccess: responseSucceeded,
        failure: async (response) => ({
            success: false,
            message: await parseApiErrorMessage(
                response,
                'Nie udało się zapisać terminów ważności. Spróbuj ponownie za chwilę.',
            ),
        }),
        revalidate: () => [
            schoolRoutes.staffMember.format({ schoolSlug, staffUuid }),
        ],
        success: () => ({
            success: true,
            message: 'Terminy ważności zostały zapisane.',
        }),
        errorMessage:
            'Nie udało się zapisać terminów ważności. Spróbuj ponownie za chwilę.',
        logLabel: 'updateStaffCertificatesAction',
    });
