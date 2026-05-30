'use server';

import { UNEXPECTED_SERVER_ERROR } from '@/lib/errors';
import { api } from '@/server';

interface RequestEmailVerificationResult {
    success: boolean;
    message?: string;
    debugEmailVerificationUrl?: string;
}

export async function requestEmailVerificationAction(): Promise<RequestEmailVerificationResult> {
    try {
        const response = await api.post(
            '/api/v1/auth/email/verification/request/',
        );
        const raw = (await response.json().catch(() => ({}))) as Record<
            string,
            unknown
        >;

        if (!response.ok) {
            return {
                success: false,
                message:
                    typeof raw.detail === 'string'
                        ? raw.detail
                        : UNEXPECTED_SERVER_ERROR,
            };
        }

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
