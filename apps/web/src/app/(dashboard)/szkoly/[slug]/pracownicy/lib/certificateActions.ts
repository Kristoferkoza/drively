'use server';

import { responseSucceeded, runMutationAction } from '@/lib/actions';
import { parseApiErrorMessage } from '@/lib/api-errors';
import { schoolRoutes } from '@/lib/routes';
import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import type { FormState } from '@/types/formState';

// L26-KAD-01 / QA-WEB-044: the whole set is sent, never a patch, mirroring
// updateStaffPermissionsAction. A field left out would clear on the backend
// anyway, so the three-field form always resubmits everything rather than
// letting an unset key silently mean "leave it alone".
export const updateStaffCertificatesAction = async (
    schoolSlug: string,
    staffUuid: string,
    dates: {
        medicalExamValidUntil: string | null;
        psychologicalExamValidUntil: string | null;
        instructorLicenceValidUntil: string | null;
    },
): Promise<FormState> =>
    runMutationAction({
        mutate: () =>
            api.patch(
                schoolsApiPaths.membershipStaffCertificates.format({
                    schoolSlug,
                    staffUuid,
                }),
                dates,
            ),
        isSuccess: responseSucceeded,
        failure: async (response) => ({
            success: false,
            message: await parseApiErrorMessage(
                response,
                'Nie udało się zapisać terminów ważności.',
            ),
        }),
        revalidate: () => [
            schoolRoutes.staffMember.format({ schoolSlug, staffUuid }),
        ],
        success: () => ({
            success: true,
            message: 'Terminy ważności zostały zapisane.',
        }),
        errorMessage: 'Nie udało się zapisać terminów ważności.',
        logLabel: 'updateStaffCertificatesAction',
    });
