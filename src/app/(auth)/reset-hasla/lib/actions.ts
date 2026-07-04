'use server';

import { getTranslations } from 'next-intl/server';

import { responseSucceeded, runMutationAction } from '@/lib/actions';
import { parseApiErrorMessage } from '@/lib/api-errors';
import { INVALID_DATA_MESSAGE, UNEXPECTED_SERVER_ERROR } from '@/lib/errors';
import { getInternalApiUrl } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';

import {
    createResetPasswordSchema,
    type ResetPasswordPayload,
} from './schemas';

const getAuthUrl = (path: string): string => {
    return new URL(path, getInternalApiUrl()).toString();
};

export const resetPassword = async (
    payload: ResetPasswordPayload,
): Promise<{ success: boolean; message?: string }> => {
    const t = await getTranslations('auth.resetPassword.errors');
    const validated = createResetPasswordSchema(t).safeParse(payload);
    if (!validated.success) {
        return { success: false, message: INVALID_DATA_MESSAGE };
    }

    return runMutationAction<Response, { success: boolean; message?: string }>({
        mutate: () =>
            fetch(getAuthUrl(authApiPaths.passwordResetConfirm.format()), {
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
        logLabel: 'resetPassword',
    });
};
