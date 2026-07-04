'use server';

import { isRedirectError } from 'next/dist/client/components/redirect-error';

import { getTranslations } from 'next-intl/server';

import { sanitizeNextPath } from '@/lib/auth/next-path';
import { INVALID_DATA_MESSAGE, UNEXPECTED_SERVER_ERROR } from '@/lib/errors';
import { createFieldGetter } from '@/lib/form';
import type { FormState } from '@/types/formState';

import { createLoginSchema } from './schemas';
import { LoginUnauthorizedError, loginService } from './service';

export const login = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const t = await getTranslations('auth.login.errors');
    const field = createFieldGetter(formData);
    const validatedFields = createLoginSchema(t).safeParse({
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
