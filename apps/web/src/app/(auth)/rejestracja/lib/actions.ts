'use server';

import { sanitizeNextPath } from '@/lib/auth/next-path';
import { INVALID_DATA_MESSAGE } from '@/lib/errors';
import type { FormState } from '@/types/form-state';

import {
    invalidAuthForm,
    parseAuthPayload,
    runRedirectingAction,
} from '../../lib/actions';
import { registerSchema } from './schemas';
import {
    RegisterConflictError,
    RegisterUnavailableError,
    registerService,
} from './service';

export const register = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const nextPath = sanitizeNextPath(formData.get('next'));
    const data = parseAuthPayload(formData, registerSchema);
    if (!data) return invalidAuthForm;

    const { confirmPassword: _confirmPassword, ...apiPayload } = data;

    return runRedirectingAction(
        () => registerService(apiPayload, nextPath),
        (error) => {
            if (error instanceof RegisterConflictError) {
                return {
                    success: false,
                    message: error.message || INVALID_DATA_MESSAGE,
                };
            }
            if (error instanceof RegisterUnavailableError) {
                return { success: false, message: error.message };
            }
            return undefined;
        },
    );
};
