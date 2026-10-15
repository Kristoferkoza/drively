import 'server-only';

import { responseSucceeded, runMutationAction } from '@/lib/actions';
import { parseApiErrorMessage } from '@/lib/api-errors';
import { readLinkSent } from '@/lib/auth/link-sent';
import { UNEXPECTED_SERVER_ERROR } from '@/lib/errors';

interface EmailVerificationRequestResult {
    success: boolean;
    message?: string;
}

// The public `/sprawdz-email` path and the profile ask the same endpoint; they
// differ in who calls it and in the sentence shown when the backend says nothing.
export const runEmailVerificationRequest = (
    request: () => Promise<Response>,
    successFallback: string,
    logLabel: string,
): Promise<EmailVerificationRequestResult> =>
    runMutationAction<Response, EmailVerificationRequestResult>({
        mutate: request,
        isSuccess: responseSucceeded,
        failure: async (response) => ({
            success: false,
            message: await parseApiErrorMessage(
                response,
                UNEXPECTED_SERVER_ERROR,
            ),
        }),
        success: async (response) => {
            const { detail, linkLifetime } = await readLinkSent(response);
            return {
                success: true,
                message: [detail ?? successFallback, linkLifetime]
                    .filter(Boolean)
                    .join(' '),
            };
        },
        errorMessage: UNEXPECTED_SERVER_ERROR,
        logLabel,
    });
