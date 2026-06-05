'use server';

import { responseSucceeded, runMutationAction } from '@/lib/actions';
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
    `/szkoly/${schoolUuid}/pracownicy`,
    `/szkoly/${schoolUuid}/pracownicy/oczekujacy`,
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

export const approvePendingStaffRequestAction = (
    schoolUuid: string,
    requestUuid: string,
) => updatePendingStaffRequest(schoolUuid, requestUuid, 'approve');

export const rejectPendingStaffRequestAction = (
    schoolUuid: string,
    requestUuid: string,
) => updatePendingStaffRequest(schoolUuid, requestUuid, 'reject');
