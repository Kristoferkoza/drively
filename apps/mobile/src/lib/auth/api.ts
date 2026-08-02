import { apiFetch } from '@/lib/api/client';

import type { RegisterValues } from './schemas';

/**
 * Creating an account from the phone (L26-MOB-A01).
 *
 * Both calls go out unauthenticated, and that is the point of this file: they
 * are the only two requests in the app made by somebody who does not have an
 * account yet, so they cannot go through the token-attaching path the rest of
 * the client uses.
 */

export type RegisterPayload = Omit<RegisterValues, 'confirmPassword'>;

export async function register(values: RegisterValues): Promise<void> {
    const { confirmPassword: _confirmPassword, ...payload } = values;

    await apiFetch('/api/v1/auth/register/', {
        method: 'POST',
        body: {
            ...payload,
            email: payload.email.trim().toLowerCase(),
        },
        auth: false,
    });
}

/**
 * Ask for the verification message again.
 *
 * The backend answers the same way whether or not the address exists, so this
 * cannot be used to find out who has an account. The screen says the same
 * thing back, rather than pretending to know more than the answer carries.
 */
export async function requestEmailVerification(email: string): Promise<void> {
    await apiFetch('/api/v1/auth/email/verification/request/', {
        method: 'POST',
        body: { email: email.trim().toLowerCase() },
        auth: false,
    });
}

/**
 * Confirm the address from the link in the message (L26-MOB-A01).
 *
 * The backend answers 204 and no tokens, so confirming unlocks the account and
 * does not sign anybody in. That is the right shape: the link travels through a
 * mailbox, and a mailbox is not proof that the person holding the phone is the
 * one who owns the account.
 */
export async function confirmEmailVerification(
    uid: string,
    token: string,
): Promise<void> {
    await apiFetch('/api/v1/auth/email/verification/confirm/', {
        method: 'POST',
        body: { uid, token },
        auth: false,
    });
}

/**
 * Ask for a password reset link (L26-MOB-A02).
 *
 * Answers the same way whether or not the address has an account, so it cannot
 * be used to find out who is registered here.
 */
export async function requestPasswordReset(email: string): Promise<void> {
    await apiFetch('/api/v1/auth/password/reset/request/', {
        method: 'POST',
        body: { email: email.trim().toLowerCase() },
        auth: false,
    });
}

/**
 * Set the new password using the pair from the link.
 *
 * Both passwords go up, because the backend compares them itself and the error
 * it returns is the one the screen shows. Checking only on the phone would put
 * two versions of the same rule in two places.
 */
export async function confirmPasswordReset(input: {
    uid: string;
    token: string;
    newPassword: string;
    confirmPassword: string;
}): Promise<void> {
    await apiFetch('/api/v1/auth/password/reset/confirm/', {
        method: 'POST',
        body: input,
        auth: false,
    });
}
