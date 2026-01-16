'use server';

import { isRedirectError } from 'next/dist/client/components/redirect-error';

import { INVALID_DATA_MESSAGE, UNEXPECTED_SERVER_ERROR } from '@/lib/errors';
import type { FormState } from '@/types/formState';

import { registerSchema } from './schemas';
import { RegisterConflictError, registerService } from './service';

export const register = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    // 1) Wizard wysyła jedno pole: payload (JSON)
    const payloadRaw = formData.get('payload');

    if (typeof payloadRaw !== 'string' || payloadRaw.length === 0) {
        return {
            success: false,
            message: INVALID_DATA_MESSAGE,
        };
    }

    // 2) Parsujemy JSON -> unknown (nie ufamy danym)
    let payload: unknown;
    try {
        payload = JSON.parse(payloadRaw);
    } catch {
        return {
            success: false,
            message: INVALID_DATA_MESSAGE,
        };
    }

    // 3) Walidujemy całość Zodem (to jest “źródło prawdy”)
    const validatedFields = registerSchema.safeParse(payload);
    if (!validatedFields.success) {
        return {
            success: false,
            message: INVALID_DATA_MESSAGE,
        };
    }

    try {
        // 4) Po walidacji mamy już typowane dane
        await registerService(validatedFields.data);

        return { success: true };
    } catch (error) {
        if (isRedirectError(error)) throw error;

        // 5) Przykład błędu domenowego (np. email zajęty)
        if (error instanceof RegisterConflictError) {
            return {
                success: false,
                message: error.message || INVALID_DATA_MESSAGE,
            };
        }
    }

    return {
        success: false,
        message: UNEXPECTED_SERVER_ERROR,
    };
};
