'use server';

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
    try {
        const response = await api.post(
            authApiPaths.emailVerificationRequest.format(),
        );

        if (!response.ok) {
            return {
                success: false,
                message: await parseApiErrorMessage(
                    response,
                    UNEXPECTED_SERVER_ERROR,
                ),
            };
        }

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
    } catch (error) {
        console.error('[requestEmailVerificationAction] API error:', error);
        return { success: false, message: UNEXPECTED_SERVER_ERROR };
    }
}
