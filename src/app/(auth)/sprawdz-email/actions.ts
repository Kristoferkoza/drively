'use server';

import { responseSucceeded, runMutationAction } from '@/lib/actions';
import { parseApiErrorMessage } from '@/lib/api-errors';
import { INVALID_DATA_MESSAGE, UNEXPECTED_SERVER_ERROR } from '@/lib/errors';
import { getInternalApiUrl } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';

import { emailVerificationRequestSchema } from './schemas';

interface EmailVerificationRequestResult {
    success: boolean;
    message?: string;
    debugEmailVerificationUrl?: string;
}

const getAuthUrl = (path: string): string => {
    return new URL(path, getInternalApiUrl()).toString();
};

export async function requestPublicEmailVerificationAction(
    email: string,
): Promise<EmailVerificationRequestResult> {
    const validated = emailVerificationRequestSchema.safeParse({ email });
    if (!validated.success) {
        return { success: false, message: INVALID_DATA_MESSAGE };
    }

    return runMutationAction<Response, EmailVerificationRequestResult>({
        mutate: () =>
            fetch(getAuthUrl(authApiPaths.emailVerificationRequest.format()), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(validated.data),
                cache: 'no-store',
            }),
        isSuccess: responseSucceeded,
        failure: async (response) => ({
            success: false,
            message: await parseApiErrorMessage(
                response,
                UNEXPECTED_SERVER_ERROR,
            ),
        }),
        success: async (response) => {
            const raw = (await response.json().catch(() => ({}))) as Record<
                string,
                unknown
            >;

            return {
                success: true,
                message:
                    typeof raw.detail === 'string'
                        ? raw.detail
                        : 'Jeśli konto wymaga weryfikacji, wysłaliśmy link potwierdzający.',
                debugEmailVerificationUrl:
                    typeof raw.debugEmailVerificationUrl === 'string'
                        ? raw.debugEmailVerificationUrl
                        : undefined,
            };
        },
        errorMessage: UNEXPECTED_SERVER_ERROR,
        logLabel: 'requestPublicEmailVerificationAction',
    });
}
