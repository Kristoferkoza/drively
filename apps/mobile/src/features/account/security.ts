import { z } from 'zod';

import { apiFetch, fetchValidated } from '@/lib/api/client';

// GET /api/v1/auth/profile/security/ — the ten most recent sign-ins.
const loginEventSchema = z.object({
    id: z.number(),
    device: z.string(),
    location: z.string(),
    date: z.string(),
    current: z.boolean(),
});

const loginHistorySchema = z.object({
    loginHistory: z.array(loginEventSchema),
});

export type LoginEvent = z.infer<typeof loginEventSchema>;

export async function fetchLoginHistory(): Promise<LoginEvent[]> {
    const { loginHistory } = await fetchValidated(
        loginHistorySchema,
        '/api/v1/auth/profile/security/',
    );
    return loginHistory;
}

export interface ChangePasswordInput {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
}

/**
 * Changes the password and, on the backend, revokes every refresh token the
 * account has.
 *
 * That revocation is the point of the feature (whoever else held a session
 * loses it), but it also kills this device's own refresh token: the app would
 * keep working until the access token expires and then drop the user at the
 * login screen for no visible reason. The caller therefore re-authenticates
 * with the new password right away - see the security screen.
 */
export async function changePassword(
    input: ChangePasswordInput,
): Promise<void> {
    await apiFetch<void>('/api/v1/auth/password/change/', {
        method: 'POST',
        body: input,
    });
}

export interface DeleteAccountInput {
    confirmation: string;
    currentPassword: string;
    refresh: string;
}

/** The phrase the backend requires before it deactivates an account. */
export const DELETE_ACCOUNT_CONFIRM_PHRASE = 'USUŃ KONTO';

export async function deleteAccount(input: DeleteAccountInput): Promise<void> {
    await apiFetch<void>('/api/v1/auth/account/', {
        method: 'DELETE',
        body: input,
    });
}
