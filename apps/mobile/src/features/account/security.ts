import { z } from 'zod';

import { apiFetch, fetchValidated } from '@/lib/api/client';

// GET /api/v1/auth/profile/security/, the ten most recent sign-ins.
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

// The backend revokes every refresh token, which is the point of the feature and
// also kills this device's own: the app would keep working until the access token
// expired and then drop the user at the login screen for no visible reason.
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

/** The phrase the backend requires before it erases an account. */
export const DELETE_ACCOUNT_CONFIRM_PHRASE = 'USUŃ KONTO';

// The same rule as the web panel's `can-delete-account.ts`, pinned by
// `validate-account-deletion-parity.mjs`: a social account has no password to give.
export const canSubmitAccountDeletion = ({
    confirmation,
    currentPassword,
    hasPassword,
}: {
    confirmation: string;
    currentPassword: string;
    hasPassword: boolean;
}): boolean =>
    confirmation === DELETE_ACCOUNT_CONFIRM_PHRASE &&
    (!hasPassword || currentPassword !== '');

export async function deleteAccount(input: DeleteAccountInput): Promise<void> {
    await apiFetch<void>('/api/v1/auth/account/', {
        method: 'DELETE',
        body: input,
    });
}
