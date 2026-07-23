'use server';

import { responseSucceeded, runMutationAction } from '@/lib/actions';
import { parseApiErrorMessage } from '@/lib/api-errors';
import { schoolRoutes } from '@/lib/routes';
import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import type { FormState } from '@/types/formState';

// UST-02 slice 2: the school-wide marker and the branch list travel together and
// the marker wins, mirroring the read path. When allBranches is true the list is
// omitted, because the backend clears it anyway.
export const updateStaffBranchesAction = async (
    schoolSlug: string,
    staffUuid: string,
    access: { allBranches: boolean; branchUuids: string[] },
): Promise<FormState> =>
    runMutationAction({
        mutate: () =>
            api.patch(
                schoolsApiPaths.membershipStaffBranches.format({
                    schoolSlug,
                    staffUuid,
                }),
                access.allBranches
                    ? { allBranches: true }
                    : {
                          allBranches: false,
                          branchUuids: access.branchUuids,
                      },
            ),
        isSuccess: responseSucceeded,
        failure: async (response) => ({
            success: false,
            message: await parseApiErrorMessage(
                response,
                'Nie udało się zapisać oddziałów.',
            ),
        }),
        revalidate: () => [
            schoolRoutes.staffMember.format({ schoolSlug, staffUuid }),
        ],
        success: () => ({
            success: true,
            message: 'Dostęp do oddziałów został zapisany.',
        }),
        errorMessage: 'Nie udało się zapisać oddziałów.',
        logLabel: 'updateStaffBranchesAction',
    });
