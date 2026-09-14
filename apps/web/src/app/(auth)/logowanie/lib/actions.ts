'use server';

import { isRedirectError } from 'next/dist/client/components/redirect-error';

import { sanitizeNextPath } from '@/lib/auth/next-path';
import { INVALID_DATA_MESSAGE, UNEXPECTED_SERVER_ERROR } from '@/lib/errors';
import { createFieldGetter } from '@/lib/form';
import type { FormState } from '@/types/form-state';

import { loginSchema } from './schemas';
import {
    LoginRateLimitedError,
    LoginUnauthorizedError,
    loginService,
} from './service';

// Outside `createMutationAction`: signing in ends in a `redirect()`, which
// Next performs by throwing, and the helper's catch would answer with a
// failure state instead of moving the browser.
export const login = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const field = createFieldGetter(formData);
    const validatedFields = loginSchema.safeParse({
        email: field('email'),
        password: field('password'),
    });

    if (!validatedFields.success) {
        return {
            success: false,
            message: INVALID_DATA_MESSAGE,
        };
    }

    try {
        const { email, password } = validatedFields.data;
        const nextPath = sanitizeNextPath(field('next'));
        await loginService(email, password, nextPath);

        return { success: true };
    } catch (error) {
        if (isRedirectError(error)) throw error;

        if (error instanceof LoginRateLimitedError) {
            return {
                success: false,
                message:
                    'Zbyt wiele prób logowania. Odczekaj chwilę i spróbuj ponownie.',
            };
        }

        if (error instanceof LoginUnauthorizedError) {
            return {
                success: false,
                message: INVALID_DATA_MESSAGE,
            };
        }
    }

    return {
        success: false,
        message: UNEXPECTED_SERVER_ERROR,
    };
};
