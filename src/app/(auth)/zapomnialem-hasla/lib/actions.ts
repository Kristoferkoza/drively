'use server';

import { z } from 'zod';

import { INVALID_DATA_MESSAGE, UNEXPECTED_SERVER_ERROR } from '@/lib/errors';
import { getInternalApiUrl } from '@/server';

const passwordResetRequestSchema = z.object({
    email: z.string().trim().email('Podaj poprawny adres email'),
});

const passwordResetResponseSchema = z.object({
    detail: z.string().optional(),
    debugResetUrl: z.string().url().optional(),
});

const getAuthUrl = (path: string): string => {
    return new URL(path, getInternalApiUrl()).toString();
};

export const requestPasswordReset = async (
    email: string,
): Promise<{ success: boolean; message: string; debugResetUrl?: string }> => {
    const validated = passwordResetRequestSchema.safeParse({ email });
    if (!validated.success) {
        return { success: false, message: INVALID_DATA_MESSAGE };
    }

    try {
        const response = await fetch(
            getAuthUrl('/api/v1/auth/password/reset/request/'),
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: validated.data.email }),
                cache: 'no-store',
            },
        );

        if (!response.ok) {
            return { success: false, message: INVALID_DATA_MESSAGE };
        }

        const parsed = passwordResetResponseSchema.safeParse(
            await response.json(),
        );
        if (!parsed.success) {
            return { success: false, message: UNEXPECTED_SERVER_ERROR };
        }

        return {
            success: true,
            message:
                parsed.data.detail ??
                'Jeśli konto istnieje, wysłaliśmy link do resetowania hasła.',
            debugResetUrl: parsed.data.debugResetUrl,
        };
    } catch (error) {
        console.error('[requestPasswordReset] API error:', error);
        return { success: false, message: UNEXPECTED_SERVER_ERROR };
    }
};
