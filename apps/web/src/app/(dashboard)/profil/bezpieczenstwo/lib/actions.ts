'use server';

import { createMutationAction } from '@/lib/actions';
import { api } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';
import { readMutation } from '@/server/read-mutation';
import type { FormState } from '@/types/form-state';

import { changePasswordSchema, type ChangePassword } from './schemas';

const changePassword = async (input: ChangePassword) =>
    readMutation(
        await api.post(authApiPaths.passwordChange.format(), {
            currentPassword: input.currentPassword,
            newPassword: input.newPassword,
            confirmPassword: input.confirmPassword,
        }),
        {
            key: 'changed',
            fallbackMessage:
                'Nie udało się zmienić hasła. Sprawdź dane i spróbuj ponownie.',
            failureCode: 'PASSWORD_CHANGE_FAILED',
        },
    );

export const changePasswordAction = createMutationAction<
    ChangePassword,
    Awaited<ReturnType<typeof changePassword>>,
    FormState
>({
    parse: (formData) => {
        const parsed = changePasswordSchema.safeParse({
            currentPassword: formData.get('currentPassword'),
            newPassword: formData.get('newPassword'),
            confirmPassword: formData.get('confirmPassword'),
        });
        return parsed.success
            ? { success: true, data: parsed.data }
            : { success: false };
    },
    mutate: changePassword,
    isSuccess: (result) => Boolean(result.changed),
    success: () => ({ success: true, message: 'Hasło zostało zmienione' }),
    failure: ({ result }) => ({
        success: false,
        message:
            result.errorMessage ??
            'Nie udało się zmienić hasła. Spróbuj ponownie później.',
    }),
    errorMessage: 'Nie udało się zmienić hasła. Spróbuj ponownie później.',
    logLabel: 'changePasswordAction',
});
