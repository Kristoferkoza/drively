import { isRedirectError } from 'next/dist/client/components/redirect-error';

import type { z } from 'zod';

import { INVALID_DATA_MESSAGE, UNEXPECTED_SERVER_ERROR } from '@/lib/errors';
import type { FormState } from '@/types/form-state';

// Signing in and signing up end in a `redirect()`, which Next performs by
// throwing, so these actions cannot use `createMutationAction`: its catch would
// swallow the redirect. No 'use server' here, or each helper would be exposed
// as an action endpoint.
export const runRedirectingAction = async (
    run: () => Promise<void>,
    mapError: (error: unknown) => FormState | undefined,
): Promise<FormState> => {
    try {
        await run();
        return { success: true };
    } catch (error) {
        if (isRedirectError(error)) throw error;
        return (
            mapError(error) ?? {
                success: false,
                message: UNEXPECTED_SERVER_ERROR,
            }
        );
    }
};

export const invalidAuthForm: FormState = {
    success: false,
    message: INVALID_DATA_MESSAGE,
};

// The multi-step forms submit their values as one JSON `payload` field.
export const parseAuthPayload = <Schema extends z.ZodType>(
    formData: FormData,
    schema: Schema,
): z.output<Schema> | null => {
    const payloadRaw = formData.get('payload');
    if (typeof payloadRaw !== 'string' || payloadRaw.length === 0) return null;

    let payload: unknown;
    try {
        payload = JSON.parse(payloadRaw);
    } catch {
        return null;
    }

    const validated = schema.safeParse(payload);
    return validated.success ? validated.data : null;
};
