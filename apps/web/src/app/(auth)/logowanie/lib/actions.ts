'use server';

import { sanitizeNextPath } from '@/lib/auth/next-path';
import { INVALID_DATA_MESSAGE } from '@/lib/errors';
import { createFieldGetter } from '@/lib/form';
import type { FormState } from '@/types/form-state';

import { invalidAuthForm, runRedirectingAction } from '../../lib/actions';
import { loginSchema } from './schemas';
import {
    LoginRateLimitedError,
    LoginUnauthorizedError,
    loginService,
} from './service';

export const login = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const field = createFieldGetter(formData);
    const validatedFields = loginSchema.safeParse({
        email: field('email'),
        password: field('password'),
    });

    if (!validatedFields.success) return invalidAuthForm;

    const { email, password } = validatedFields.data;
    const nextPath = sanitizeNextPath(field('next'));

    return runRedirectingAction(
        () => loginService(email, password, nextPath),
        (error) => {
            if (error instanceof LoginRateLimitedError) {
                return {
                    success: false,
                    message:
                        'Zbyt wiele prób logowania. Odczekaj chwilę i spróbuj ponownie.',
                };
            }
            if (error instanceof LoginUnauthorizedError) {
                return { success: false, message: INVALID_DATA_MESSAGE };
            }
            return undefined;
        },
    );
};
