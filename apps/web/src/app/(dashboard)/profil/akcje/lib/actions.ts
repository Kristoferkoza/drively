'use server';

import { createMutationAction } from '@/lib/actions';
import { api, clearAuthCookies, getRefreshToken } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';
import { readMutation } from '@/server/read-mutation';
import type { FormState } from '@/types/form-state';

import { deleteAccountSchema, type DeleteAccountPayload } from './schemas';

const UNEXPECTED_MESSAGE =
    'Nie udało się usunąć konta. Spróbuj ponownie później.';

const deleteAccount = async (input: DeleteAccountPayload) => {
    const refresh = await getRefreshToken();
    const result = await readMutation(
        await api.del(authApiPaths.account.format(), {
            confirmation: input.confirmation,
            currentPassword: input.currentPassword,
            refresh: refresh ?? '',
        }),
        {
            key: 'deleted',
            fallbackMessage:
                'Nie udało się usunąć konta. Sprawdź dane i spróbuj ponownie.',
            failureCode: 'ACCOUNT_DELETE_FAILED',
        },
    );
    if (result.deleted) await clearAuthCookies();
    return result;
};

export const deleteAccountAction = createMutationAction<
    DeleteAccountPayload,
    Awaited<ReturnType<typeof deleteAccount>>,
    FormState
>({
    parse: (formData) => {
        const parsed = deleteAccountSchema.safeParse({
            confirmation: formData.get('confirmation') ?? '',
            currentPassword: formData.get('currentPassword') ?? '',
        });
        return parsed.success
            ? { success: true, data: parsed.data }
            : { success: false };
    },
    mutate: deleteAccount,
    isSuccess: (result) => Boolean(result.deleted),
    success: () => ({ success: true, message: 'Konto zostało usunięte' }),
    failure: ({ result }) => ({
        success: false,
        message: result.errorMessage ?? UNEXPECTED_MESSAGE,
    }),
    errorMessage: UNEXPECTED_MESSAGE,
    logLabel: 'deleteAccountAction',
});
