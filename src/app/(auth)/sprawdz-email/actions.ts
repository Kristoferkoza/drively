'use server';

import { z } from 'zod';

import { INVALID_DATA_MESSAGE, UNEXPECTED_SERVER_ERROR } from '@/lib/errors';
import { getInternalApiUrl } from '@/server';

const emailVerificationRequestSchema = z.object({
    email: z.email(),
});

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

    try {
        const response = await fetch(
            getAuthUrl('/api/v1/auth/email/verification/request/'),
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(validated.data),
                cache: 'no-store',
            },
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
                    : 'Jeśli konto wymaga weryfikacji, wysłaliśmy link potwierdzający.',
            debugEmailVerificationUrl:
                typeof raw.debugEmailVerificationUrl === 'string'
                    ? raw.debugEmailVerificationUrl
                    : undefined,
        };
    } catch (error) {
        console.error(
            '[requestPublicEmailVerificationAction] API error:',
            error,
        );
        return { success: false, message: UNEXPECTED_SERVER_ERROR };
    }
}
