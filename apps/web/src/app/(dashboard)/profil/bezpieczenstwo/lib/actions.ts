'use server';

import { parseApiErrorMessage } from '@/lib/api-errors';
import { api } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';

import { changePasswordSchema, type ChangePassword } from './schemas';

// Outside the mutation helper, which answers with a `FormState`: this throws
// so the dialog that called it can keep the form open on the message.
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
        throw new Error(
            await parseApiErrorMessage(
                response,
                'Nie udało się zmienić hasła. Sprawdź dane i spróbuj ponownie.',
            ),
        );
    }

    throw new Error('Nie udało się zmienić hasła. Spróbuj ponownie później.');
};
