'use server';

import { isRedirectError } from 'next/dist/client/components/redirect-error';

import { sanitizeNextPath } from '@/lib/auth/next-path';
import { INVALID_DATA_MESSAGE, UNEXPECTED_SERVER_ERROR } from '@/lib/errors';
import type { FormState } from '@/types/form-state';

import { registerSchema } from './schemas';
import {
    RegisterConflictError,
    RegisterUnavailableError,
    registerService,
} from './service';

// Outside `createMutationAction` for the same reason as sign-in: the service
// ends in a `redirect()`, which Next performs by throwing.
export const register = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const payloadRaw = formData.get('payload');
    const nextPath = sanitizeNextPath(formData.get('next'));

    if (typeof payloadRaw !== 'string' || payloadRaw.length === 0) {
        return { success: false, message: INVALID_DATA_MESSAGE };
    }

    let payload: unknown;
    try {
        payload = JSON.parse(payloadRaw);
    } catch {
        return { success: false, message: INVALID_DATA_MESSAGE };
    }

    const validated = registerSchema.safeParse(payload);
    if (!validated.success) {
        return { success: false, message: INVALID_DATA_MESSAGE };
    }

    const { confirmPassword: _confirmPassword, ...apiPayload } = validated.data;

    try {
        await registerService(apiPayload, nextPath);
        return { success: true };
    } catch (error) {
        if (isRedirectError(error)) throw error;

        if (error instanceof RegisterConflictError) {
            return {
                success: false,
                message: error.message || INVALID_DATA_MESSAGE,
            };
        }

        if (error instanceof RegisterUnavailableError) {
            return { success: false, message: error.message };
        }

        return { success: false, message: UNEXPECTED_SERVER_ERROR };
    }
};
