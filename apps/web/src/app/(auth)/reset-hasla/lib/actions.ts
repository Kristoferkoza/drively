'use server';

import { responseSucceeded, runMutationAction } from '@/lib/actions';
import { parseApiErrorMessage } from '@/lib/api-errors';
import { INVALID_DATA_MESSAGE, UNEXPECTED_SERVER_ERROR } from '@/lib/errors';
import { backendUrl } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';

import { resetPasswordSchema, type ResetPasswordPayload } from './schemas';

export const acceptSchoolInvitation = async (
    payload: ResetPasswordPayload,
): Promise<{ success: boolean; message?: string }> =>
    submitNewPassword(
        payload,
        authApiPaths.invitationAccept.format(),
        'acceptSchoolInvitation',
    );

export const resetPassword = async (
    payload: ResetPasswordPayload,
): Promise<{ success: boolean; message?: string }> =>
    submitNewPassword(
        payload,
        authApiPaths.passwordResetConfirm.format(),
        'resetPassword',
    );

// One shape, two destinations: the links differ only in which endpoint decides
// what else may be unlocked, so validation and error handling stay in one place.
const submitNewPassword = async (
    payload: ResetPasswordPayload,
    path: string,
    logLabel: string,
): Promise<{ success: boolean; message?: string }> => {
    const validated = resetPasswordSchema.safeParse(payload);
    if (!validated.success) {
        return { success: false, message: INVALID_DATA_MESSAGE };
    }

    return runMutationAction<Response, { success: boolean; message?: string }>({
        mutate: () =>
            fetch(backendUrl(path), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(validated.data),
                cache: 'no-store',
            }),
        isSuccess: responseSucceeded,
        failure: async (response) => ({
            success: false,
            message: await parseApiErrorMessage(response, INVALID_DATA_MESSAGE),
        }),
        success: () => ({ success: true }),
        errorMessage: UNEXPECTED_SERVER_ERROR,
        logLabel,
    });
};
