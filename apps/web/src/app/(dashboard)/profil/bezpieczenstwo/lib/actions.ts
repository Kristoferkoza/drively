'use server';

import { api } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';

import { changePasswordSchema, type ChangePassword } from './schemas';

class ChangePasswordError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'ChangePasswordError';
        Object.setPrototypeOf(this, ChangePasswordError.prototype);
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

    return 'Nie udało się zmienić hasła. Sprawdź dane i spróbuj ponownie.';
};

export const changePasswordAction = async (
    payload: ChangePassword,
): Promise<void> => {
    const parsed = changePasswordSchema.parse(payload);

    const response = await api.post(authApiPaths.passwordChange.format(), {
        currentPassword: parsed.currentPassword,
        newPassword: parsed.newPassword,
        confirmPassword: parsed.confirmPassword,
    });

    if (response.status === 204) return;

    if (response.status === 400) {
        throw new ChangePasswordError(
            await getFirstValidationMessage(response),
        );
    }

    throw new ChangePasswordError(
        'Nie udało się zmienić hasła. Spróbuj ponownie później.',
    );
};
