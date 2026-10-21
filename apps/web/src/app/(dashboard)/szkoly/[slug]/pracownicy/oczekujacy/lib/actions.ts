'use server';

import { responseSucceeded, runMutationAction } from '@/lib/actions';
import { parseApiErrorMessage } from '@/lib/api-errors';
import { schoolRoutes } from '@/lib/routes';
import type { WorkPermissionPresetKey } from '@/lib/work-permissions';
import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import type { FormState } from '@/types/form-state';

const getFailureMessage = (action: 'approve' | 'reject') =>
    action === 'approve'
        ? 'Nie udało się zatwierdzić zgłoszenia. Spróbuj ponownie za chwilę.'
        : 'Nie udało się odrzucić zgłoszenia. Spróbuj ponownie za chwilę.';

const getSuccessMessage = (action: 'approve' | 'reject') =>
    action === 'approve'
        ? 'Pracownik został zatwierdzony.'
        : 'Zgłoszenie zostało odrzucone.';

const getStaffRequestPaths = (schoolSlug: string) => [
    schoolRoutes.staff.format({ schoolSlug }),
    schoolRoutes.staffRequests.format({ schoolSlug }),
];

const updatePendingStaffRequest = async (
    schoolSlug: string,
    requestUuid: string,
    action: 'approve' | 'reject',
    body?: { preset: WorkPermissionPresetKey },
): Promise<FormState> => {
    return runMutationAction({
        mutate: () =>
            api.post(
                schoolsApiPaths.membershipJoinRequestAction.format({
                    schoolSlug,
                    requestUuid,
                    action,
                }),
                body,
            ),
        isSuccess: responseSucceeded,
        revalidate: () => getStaffRequestPaths(schoolSlug),
        success: () => ({ success: true, message: getSuccessMessage(action) }),
        // A refused grant has a reason worth reading, "nie możesz nadać
        // uprawnień, których sam nie masz: Finanse" tells the admin what to do
        // next, while a generic failure sends them to support.
        failure: async (response) => ({
            success: false,
            message: await parseApiErrorMessage(
                response,
                getFailureMessage(action),
            ),
        }),
        errorMessage: getFailureMessage(action),
        logLabel: 'updatePendingStaffRequest',
    });
};

// The preset is required by the API: an approval without a chosen
// grant is a 400, not a default.
export const approvePendingStaffRequestAction = async (
    schoolSlug: string,
    requestUuid: string,
    preset: WorkPermissionPresetKey,
): Promise<FormState> =>
    updatePendingStaffRequest(schoolSlug, requestUuid, 'approve', { preset });

export const rejectPendingStaffRequestAction = async (
    schoolSlug: string,
    requestUuid: string,
): Promise<FormState> =>
    updatePendingStaffRequest(schoolSlug, requestUuid, 'reject');
