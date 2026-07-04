'use server';

import { isRedirectError } from 'next/dist/client/components/redirect-error';

import { getTranslations } from 'next-intl/server';

import { INVALID_DATA_MESSAGE, UNEXPECTED_SERVER_ERROR } from '@/lib/errors';
import type { FormState } from '@/types/formState';

import { createRegisterSchema, type RegisterApiPayload } from './schemas';
import { RegisterConflictError, registerService } from './service';

export const register = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const payloadRaw = formData.get('payload');

    if (typeof payloadRaw !== 'string' || payloadRaw.length === 0) {
        return { success: false, message: INVALID_DATA_MESSAGE };
    }

    let payload: unknown;
    try {
        payload = JSON.parse(payloadRaw);
    } catch {
        return { success: false, message: INVALID_DATA_MESSAGE };
    }

    const t = await getTranslations('auth.register.errors');
    const validated = createRegisterSchema(t).safeParse(payload);
    if (!validated.success) {
        return { success: false, message: INVALID_DATA_MESSAGE };
    }

    const apiPayload: RegisterApiPayload = {
        firstName: validated.data.firstName,
        lastName: validated.data.lastName,
        birthDate: validated.data.birthDate,
        email: validated.data.email,
        phone: validated.data.phone,
        password: validated.data.password,
        confirmData: validated.data.confirmData,
        acceptTerms: validated.data.acceptTerms,
        acceptPrivacy: validated.data.acceptPrivacy,
    };

    try {
        await registerService(apiPayload);
        return { success: true };
    } catch (error) {
        if (isRedirectError(error)) throw error;

        if (error instanceof RegisterConflictError) {
            return {
                success: false,
                message: error.message || INVALID_DATA_MESSAGE,
            };
        }

        return { success: false, message: UNEXPECTED_SERVER_ERROR };
    }
};
