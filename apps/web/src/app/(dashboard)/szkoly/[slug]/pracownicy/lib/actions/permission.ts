'use server';

import { responseSucceeded, runMutationAction } from '@/lib/actions';
import { parseApiErrorMessage } from '@/lib/api-errors';
import { schoolRoutes } from '@/lib/routes';
import type { DataScope, WorkPermissions } from '@/lib/work-permissions';
import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import type { FormState } from '@/types/form-state';

// The whole map is sent, never a patch: a merge would make take-this-away
// indistinguishable from leave-it-alone, and revoking is the half that matters.
// The data scope rides along because it is the same decision.
export const updateStaffAccessAction = async (
    schoolSlug: string,
    staffUuid: string,
    access: {
        permissions: WorkPermissions;
        dataScope: DataScope;
        branchUuids: string[];
    },
    expectedUpdatedAt: string,
): Promise<FormState> =>
    runMutationAction({
        mutate: () =>
            api.patch(
                schoolsApiPaths.membershipStaffPermissions.format({
                    schoolSlug,
                    staffUuid,
                }),
                {
                    permissions: access.permissions,
                    dataScope: access.dataScope,
                    // Only meaningful for the branch scope; the backend clears
                    // the list for the other two rather than letting a stale
                    // assignment reappear if somebody switches back.
                    branchUuids:
                        access.dataScope === 'branches'
                            ? access.branchUuids
                            : [],
                    expectedUpdatedAt,
                },
            ),
        isSuccess: responseSucceeded,
        failure: async (response) => ({
            success: false,
            // The refusal names the permission the admin does not hold, which
            // is the only useful thing to say when a grant is rejected.
            message: await parseApiErrorMessage(
                response,
                'Nie udało się zapisać uprawnień. Spróbuj ponownie za chwilę.',
            ),
        }),
        revalidate: () => [
            schoolRoutes.staff.format({ schoolSlug }),
            schoolRoutes.staffMember.format({ schoolSlug, staffUuid }),
        ],
        success: () => ({
            success: true,
            message: 'Dostęp został zapisany.',
        }),
        errorMessage:
            'Nie udało się zapisać dostępu. Spróbuj ponownie za chwilę.',
        logLabel: 'updateStaffAccessAction',
    });
