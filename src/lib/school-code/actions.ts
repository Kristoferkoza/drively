'use server';

import { parseApiErrorMessage } from '@/lib/api-errors';
import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import type { FormState } from '@/types/formState';

import { schoolCodeSchema } from './schemas';

const REQUEST_JOIN_SCHOOL_ERROR_MESSAGE = 'Nie udało się wysłać prośby.';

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
                message: await parseApiErrorMessage(
                    response,
                    REQUEST_JOIN_SCHOOL_ERROR_MESSAGE,
                ),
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
            message: REQUEST_JOIN_SCHOOL_ERROR_MESSAGE,
        };
    }
};
