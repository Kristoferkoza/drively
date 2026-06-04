'use server';

import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import type { FormState } from '@/types/formState';

import { schoolCodeSchema } from './schemas';

const extractApiErrorMessage = async (response: Response): Promise<string> => {
    try {
        const raw = (await response.json()) as unknown;

        const findMessage = (value: unknown): string | null => {
            if (typeof value === 'string') return value;
            if (Array.isArray(value)) {
                for (const item of value) {
                    const message = findMessage(item);
                    if (message) return message;
                }
            }
            if (value && typeof value === 'object') {
                for (const item of Object.values(value)) {
                    const message = findMessage(item);
                    if (message) return message;
                }
            }
            return null;
        };

        return findMessage(raw) ?? 'Nie udało się wysłać prośby.';
    } catch {
        return 'Nie udało się wysłać prośby.';
    }
};

export const requestJoinSchoolAction = async (
    _prevState: FormState,
    formData: FormData,
): Promise<FormState> => {
    const parsed = schoolCodeSchema.safeParse({
        code: formData.get('code'),
    });

    if (!parsed.success) {
        return {
            success: false,
            message:
                parsed.error.issues[0]?.message ?? 'Niepoprawny kod szkoły.',
        };
    }

    try {
        const response = await api.post(schoolsApiPaths.joinRequests.format(), {
            code: parsed.data.code,
        });

        if (!response.ok) {
            return {
                success: false,
                message: await extractApiErrorMessage(response),
            };
        }

        return {
            success: true,
            message:
                response.status === 200
                    ? 'Prośba została już wcześniej wysłana.'
                    : 'Prośba została wysłana.',
            description:
                'Szkoła zobaczy ją na liście oczekujących pracowników.',
        };
    } catch (error) {
        console.error('[requestJoinSchoolAction] API error:', error);
        return {
            success: false,
            message: 'Nie udało się wysłać prośby.',
        };
    }
};
