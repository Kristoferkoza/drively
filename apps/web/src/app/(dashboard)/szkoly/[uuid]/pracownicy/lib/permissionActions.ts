'use server';

import { responseSucceeded, runMutationAction } from '@/lib/actions';
import { parseApiErrorMessage } from '@/lib/api-errors';
import { schoolRoutes } from '@/lib/routes';
import type { WorkPermissions } from '@/lib/work-permissions';
import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import type { FormState } from '@/types/formState';

// UST-01: the whole map is sent, never a patch. A merge would make "take this
// away" indistinguishable from "leave it alone", and revoking is the half that
// matters.
export const updateStaffPermissionsAction = async (
    schoolUuid: string,
    staffUuid: string,
    permissions: WorkPermissions,
): Promise<FormState> =>
    runMutationAction({
        mutate: () =>
            api.patch(
                schoolsApiPaths.membershipStaffPermissions.format({
                    schoolUuid,
                    staffUuid,
                }),
                { permissions },
            ),
        isSuccess: responseSucceeded,
        failure: async (response) => ({
            success: false,
            // The refusal names the permission the admin does not hold, which
            // is the only useful thing to say when a grant is rejected.
            message: await parseApiErrorMessage(
                response,
                'Nie udało się zapisać uprawnień.',
            ),
        }),
        revalidate: () => [
            schoolRoutes.staff.format({ schoolUuid }),
            schoolRoutes.staffMember.format({ schoolUuid, staffUuid }),
        ],
        success: () => ({
            success: true,
            message: 'Uprawnienia zostały zapisane.',
        }),
        errorMessage: 'Nie udało się zapisać uprawnień.',
        logLabel: 'updateStaffPermissionsAction',
    });
