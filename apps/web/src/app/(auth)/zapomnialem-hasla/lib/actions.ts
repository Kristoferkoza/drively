'use server';

import { z } from 'zod';

import { responseSucceeded, runMutationAction } from '@/lib/actions';
import { parseApiErrorMessage } from '@/lib/api-errors';
import { INVALID_DATA_MESSAGE, UNEXPECTED_SERVER_ERROR } from '@/lib/errors';
import { getInternalApiUrl } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';

import { passwordResetRequestSchema } from './schemas';

const passwordResetResponseSchema = z.object({
    detail: z.string().optional(),
});

const getAuthUrl = (path: string): string => {
    return new URL(path, getInternalApiUrl()).toString();
};

export const requestPasswordReset = async (
    email: string,
): Promise<{ success: boolean; message: string }> => {
    const validated = passwordResetRequestSchema.safeParse({ email });
    if (!validated.success) {
        return { success: false, message: INVALID_DATA_MESSAGE };
    }

    return runMutationAction<Response, { success: boolean; message: string }>({
        mutate: () =>
            fetch(getAuthUrl(authApiPaths.passwordResetRequest.format()), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: validated.data.email }),
                cache: 'no-store',
            }),
        isSuccess: responseSucceeded,
        // The backend answers 503 when the mail channel is down, and "podane
        // dane są nieprawidłowe" would blame the user for it.
        failure: async (response) => ({
            success: false,
            message: await parseApiErrorMessage(response, INVALID_DATA_MESSAGE),
        }),
        success: async (response) => {
            const parsed = passwordResetResponseSchema.safeParse(
                await response.json(),
            );
            if (!parsed.success) {
                return { success: false, message: UNEXPECTED_SERVER_ERROR };
            }

            return {
                success: true,
                message:
                    parsed.data.detail ??
                    'Jeśli konto istnieje, wysłaliśmy link do resetowania hasła.',
            };
        },
        errorMessage: UNEXPECTED_SERVER_ERROR,
        logLabel: 'requestPasswordReset',
    });
};
