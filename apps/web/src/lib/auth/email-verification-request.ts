import 'server-only';

import { responseSucceeded, runMutationAction } from '@/lib/actions';
import { parseApiErrorMessage, parseApiSuccessMessage } from '@/lib/api-errors';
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
        success: async (response) => ({
            success: true,
            message: await parseApiSuccessMessage(response, successFallback),
        }),
        errorMessage: UNEXPECTED_SERVER_ERROR,
        logLabel,
    });
