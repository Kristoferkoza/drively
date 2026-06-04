'use server';

import { z } from 'zod';

import { INVALID_DATA_MESSAGE, UNEXPECTED_SERVER_ERROR } from '@/lib/errors';
import { getInternalApiUrl } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';

const confirmEmailSchema = z.object({
    uid: z.string().min(1),
    token: z.string().min(1),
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
    } catch {
        return null;
    }

    return null;
};

export const confirmEmail = async (payload: {
    uid: string;
    token: string;
}): Promise<{ success: boolean; message?: string }> => {
    const validated = confirmEmailSchema.safeParse(payload);
    if (!validated.success) {
        return { success: false, message: INVALID_DATA_MESSAGE };
    }

    try {
        const response = await fetch(
            getAuthUrl(authApiPaths.emailVerificationConfirm.format()),
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(validated.data),
            },
        );

        if (!response.ok) {
            return {
                success: false,
                message:
                    (await getFirstValidationMessage(response)) ??
                    'Link potwierdzający adres e-mail jest nieprawidłowy albo wygasł.',
            };
        }

        return { success: true };
    } catch (error) {
        console.error('[confirmEmail] API error:', error);
        return { success: false, message: UNEXPECTED_SERVER_ERROR };
    }
};
