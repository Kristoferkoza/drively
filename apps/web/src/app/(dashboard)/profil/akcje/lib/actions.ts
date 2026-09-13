'use server';

import { parseApiErrorMessage } from '@/lib/api-errors';
import { api, clearAuthCookies, getRefreshToken } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';

import { deleteAccountSchema, type DeleteAccountPayload } from './schemas';

// Outside the mutation helper, which answers with a `FormState`: this throws
// so the dialog that called it can keep the form open on the message.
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
        throw new Error(
            await parseApiErrorMessage(
                response,
                'Nie udało się usunąć konta. Sprawdź dane i spróbuj ponownie.',
            ),
        );
    }

    throw new Error('Nie udało się usunąć konta. Spróbuj ponownie później.');
};
