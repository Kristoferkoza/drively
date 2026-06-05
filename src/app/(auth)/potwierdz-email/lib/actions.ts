'use server';

import { z } from 'zod';

import { responseSucceeded, runMutationAction } from '@/lib/actions';
import { parseApiErrorMessage } from '@/lib/api-errors';
import { INVALID_DATA_MESSAGE, UNEXPECTED_SERVER_ERROR } from '@/lib/errors';
import { getInternalApiUrl } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';

const confirmEmailSchema = z.object({
    uid: z.string().min(1),
    token: z.string().min(1),
});

const getAuthUrl = (path: string): string => {
    return new URL(path, getInternalApiUrl()).toString();
};

export const confirmEmail = async (payload: {
    uid: string;
    token: string;
}): Promise<{ success: boolean; message?: string }> => {
    const validated = confirmEmailSchema.safeParse(payload);
    if (!validated.success) {
        return { success: false, message: INVALID_DATA_MESSAGE };
    }

    return runMutationAction<Response, { success: boolean; message?: string }>({
        mutate: () =>
            fetch(
                getAuthUrl(authApiPaths.emailVerificationConfirm.format()),
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(validated.data),
                },
            ),
        isSuccess: responseSucceeded,
        failure: async (response) => ({
            success: false,
            message: await parseApiErrorMessage(
                response,
                'Link potwierdzający adres e-mail jest nieprawidłowy albo wygasł.',
            ),
        }),
        success: () => ({ success: true }),
        errorMessage: UNEXPECTED_SERVER_ERROR,
        logLabel: 'confirmEmail',
    });
};
