'use server';

import { runEmailVerificationRequest } from '@/lib/auth/email-verification-request';
import { INVALID_DATA_MESSAGE } from '@/lib/errors';
import { backendFetch } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';

import { emailVerificationRequestSchema } from './schemas';

export async function requestPublicEmailVerificationAction(email: string) {
    const validated = emailVerificationRequestSchema.safeParse({ email });
    if (!validated.success) {
        return { success: false, message: INVALID_DATA_MESSAGE };
    }

    // Neutral on purpose: this path must not tell who has an account.
    return runEmailVerificationRequest(
        () =>
            backendFetch(authApiPaths.emailVerificationRequest.format(), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(validated.data),
                cache: 'no-store',
            }),
        'Jeśli konto wymaga weryfikacji, wysłaliśmy link potwierdzający.',
        'requestPublicEmailVerificationAction',
    );
}
