'use server';

import { api, clearAuthCookies, getRefreshToken } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';

import { deleteAccountSchema, type DeleteAccountPayload } from './schemas';

class DeleteAccountError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'DeleteAccountError';
        Object.setPrototypeOf(this, DeleteAccountError.prototype);
    }
}

const getFirstValidationMessage = async (
    response: Response,
): Promise<string> => {
    try {
        const raw = await response.json();

        if (raw && typeof raw === 'object') {
            const values = Object.values(raw as Record<string, unknown>);
            const first = values[0];

            if (Array.isArray(first) && typeof first[0] === 'string') {
                return first[0];
            }

            if (typeof first === 'string') return first;
        }
    } catch {
        // Ignore parsing errors and use the generic message below.
    }

    return 'Nie udało się dezaktywować konta. Sprawdź dane i spróbuj ponownie.';
};

export const deleteAccountAction = async (
    payload: DeleteAccountPayload,
): Promise<void> => {
    const parsed = deleteAccountSchema.parse(payload);
    const refresh = await getRefreshToken();

    const response = await api.del(authApiPaths.account.format(), {
        confirmation: parsed.confirmation,
        currentPassword: parsed.currentPassword,
        refresh: refresh ?? '',
    });

    if (response.status === 204) {
        await clearAuthCookies();
        return;
    }

    if (response.status === 400) {
        throw new DeleteAccountError(await getFirstValidationMessage(response));
    }

    throw new DeleteAccountError(
        'Nie udało się dezaktywować konta. Spróbuj ponownie później.',
    );
};
