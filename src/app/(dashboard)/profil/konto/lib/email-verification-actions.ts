'use server';

import { responseSucceeded, runMutationAction } from '@/lib/actions';
import { parseApiErrorMessage } from '@/lib/api-errors';
import { UNEXPECTED_SERVER_ERROR } from '@/lib/errors';
import { api } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';

interface RequestEmailVerificationResult {
    success: boolean;
    message?: string;
    debugEmailVerificationUrl?: string;
}

export async function requestEmailVerificationAction(): Promise<RequestEmailVerificationResult> {
    return runMutationAction<Response, RequestEmailVerificationResult>({
        mutate: () =>
            api.post(authApiPaths.emailVerificationRequest.format()),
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
                        : 'Wysłaliśmy link potwierdzający adres e-mail.',
                debugEmailVerificationUrl:
                    typeof raw.debugEmailVerificationUrl === 'string'
                        ? raw.debugEmailVerificationUrl
                        : undefined,
            };
        },
        errorMessage: UNEXPECTED_SERVER_ERROR,
        logLabel: 'requestEmailVerificationAction',
    });
}
