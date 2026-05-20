'use server';

import { z } from 'zod';

import { INVALID_DATA_MESSAGE, UNEXPECTED_SERVER_ERROR } from '@/lib/errors';
import { getInternalApiUrl } from '@/server';

const resetPasswordSchema = z
    .object({
        uid: z.string().min(1),
        token: z.string().min(1),
        newPassword: z.string().min(10, 'Hasło musi mieć minimum 10 znaków'),
        confirmPassword: z
            .string()
            .min(10, 'Hasło musi mieć minimum 10 znaków'),
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
        path: ['confirmPassword'],
        message: 'Hasła nie są zgodne',
    });

const getAuthUrl = (path: string): string => {
    return new URL(path, getInternalApiUrl()).toString();
};

const getFirstValidationMessage = async (
    response: Response,
): Promise<string | null> => {
    try {
        const raw = (await response.json()) as Record<string, unknown>;
        const first = Object.values(raw).at(0);
        if (typeof first === 'string') return first;
        if (Array.isArray(first) && typeof first.at(0) === 'string') {
            return first.at(0) ?? null;
        }
        if (first && typeof first === 'object') {
            const nested = Object.values(first as Record<string, unknown>).at(0);
            if (Array.isArray(nested) && typeof nested.at(0) === 'string') {
                return nested.at(0) ?? null;
            }
            if (typeof nested === 'string') return nested;
        }
    } catch {
        return null;
    }

    return null;
};

export const resetPassword = async (payload: {
    uid: string;
    token: string;
    newPassword: string;
    confirmPassword: string;
}): Promise<{ success: boolean; message?: string }> => {
    const validated = resetPasswordSchema.safeParse(payload);
    if (!validated.success) {
        return { success: false, message: INVALID_DATA_MESSAGE };
    }

    try {
        const response = await fetch(
            getAuthUrl('/api/v1/auth/password/reset/confirm/'),
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(validated.data),
                cache: 'no-store',
            },
        );

        if (!response.ok) {
            return {
                success: false,
                message:
                    (await getFirstValidationMessage(response)) ??
                    INVALID_DATA_MESSAGE,
            };
        }

        return { success: true };
    } catch (error) {
        console.error('[resetPassword] API error:', error);
        return { success: false, message: UNEXPECTED_SERVER_ERROR };
    }
};
