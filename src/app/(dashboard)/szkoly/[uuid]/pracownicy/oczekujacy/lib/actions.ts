'use server';

import { responseSucceeded, runMutationAction } from '@/lib/actions';
import { schoolRoutes } from '@/lib/routes';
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

const updatePendingStaffRequest = async (
    schoolUuid: string,
    requestUuid: string,
    action: 'approve' | 'reject',
): Promise<FormState> => {
    return runMutationAction({
        mutate: () =>
            api.post(
                schoolsApiPaths.membershipJoinRequestAction.format({
                    schoolUuid,
                    requestUuid,
                    action,
                }),
            ),
        isSuccess: responseSucceeded,
        revalidate: () => getStaffRequestPaths(schoolUuid),
        success: () => ({ success: true, message: getSuccessMessage(action) }),
        errorMessage: getFailureMessage(action),
        logLabel: 'updatePendingStaffRequest',
    });
};

export const approvePendingStaffRequestAction = async (
    schoolUuid: string,
    requestUuid: string,
): Promise<FormState> =>
    updatePendingStaffRequest(schoolUuid, requestUuid, 'approve');

export const rejectPendingStaffRequestAction = async (
    schoolUuid: string,
    requestUuid: string,
): Promise<FormState> =>
    updatePendingStaffRequest(schoolUuid, requestUuid, 'reject');
