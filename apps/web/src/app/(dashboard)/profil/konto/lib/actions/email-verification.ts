'use server';

import { runEmailVerificationRequest } from '@/lib/auth/email-verification-request';
import { api } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';

export async function requestEmailVerificationAction() {
    return runEmailVerificationRequest(
        () => api.post(authApiPaths.emailVerificationRequest.format()),
        'Wysłaliśmy link potwierdzający adres e-mail.',
        'requestEmailVerificationAction',
    );
}
