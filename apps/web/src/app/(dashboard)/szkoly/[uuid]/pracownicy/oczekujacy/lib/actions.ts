'use server';

import { responseSucceeded, runMutationAction } from '@/lib/actions';
import { schoolRoutes } from '@/lib/routes';
import type { WorkPermissionPresetKey } from '@/lib/work-permissions';
import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import type { FormState } from '@/types/formState';

const getFailureMessage = (action: 'approve' | 'reject') =>
    action === 'approve'
        ? 'Nie udało się zatwierdzić zgłoszenia.'
        : 'Nie udało się odrzucić zgłoszenia.';

const getSuccessMessage = (action: 'approve' | 'reject') =>
    action === 'approve'
        ? 'Pracownik został zatwierdzony.'
        : 'Zgłoszenie zostało odrzucone.';

const getStaffRequestPaths = (schoolUuid: string) => [
    schoolRoutes.staff.format({ schoolUuid }),
    schoolRoutes.staffRequests.format({ schoolUuid }),
];

// A refused grant has a reason worth reading — "nie możesz nadać uprawnień,
// których sam nie masz: Finanse" tells the admin what to do next, while a
// generic failure sends them to support.
const readDeniedReason = async (response: Response): Promise<string | null> => {
    if (response.status !== 403) return null;

    try {
        const body: unknown = await response.json();
        const detail =
            typeof body === 'object' && body !== null && 'detail' in body
                ? body.detail
                : null;
        return typeof detail === 'string' && detail ? detail : null;
    } catch {
        return null;
    }
};

const updatePendingStaffRequest = async (
    schoolUuid: string,
    requestUuid: string,
    action: 'approve' | 'reject',
    body?: { preset: WorkPermissionPresetKey },
): Promise<FormState> => {
    return runMutationAction({
        mutate: () =>
            api.post(
                schoolsApiPaths.membershipJoinRequestAction.format({
                    schoolUuid,
                    requestUuid,
                    action,
                }),
                body,
            ),
        isSuccess: responseSucceeded,
        revalidate: () => getStaffRequestPaths(schoolUuid),
        success: () => ({ success: true, message: getSuccessMessage(action) }),
        failure: async (response) => ({
            success: false,
            message:
                (await readDeniedReason(response)) ?? getFailureMessage(action),
        }),
        errorMessage: getFailureMessage(action),
        logLabel: 'updatePendingStaffRequest',
    });
};

// The preset is required by the API (ONB-01): an approval without a chosen
// grant is a 400, not a default.
export const approvePendingStaffRequestAction = async (
    schoolUuid: string,
    requestUuid: string,
    preset: WorkPermissionPresetKey,
): Promise<FormState> =>
    updatePendingStaffRequest(schoolUuid, requestUuid, 'approve', { preset });

export const rejectPendingStaffRequestAction = async (
    schoolUuid: string,
    requestUuid: string,
): Promise<FormState> =>
    updatePendingStaffRequest(schoolUuid, requestUuid, 'reject');
