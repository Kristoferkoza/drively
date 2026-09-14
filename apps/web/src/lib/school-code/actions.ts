'use server';

import {
    createMutationAction,
    responseSucceeded,
    type ValidationResult,
} from '@/lib/actions';
import { parseApiErrorMessage } from '@/lib/api-errors';
import { dashboardRoutes, schoolRoutes } from '@/lib/routes';
import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import type { FormState } from '@/types/form-state';

import { schoolCodeSchema } from './schemas';

const REQUEST_JOIN_SCHOOL_ERROR_MESSAGE = 'Nie udało się wysłać prośby.';

interface SchoolJoinCodeInput {
    code: string;
}

const getSchoolJoinCodeInput = (
    formData: FormData,
): ValidationResult<SchoolJoinCodeInput> => {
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

    return { success: true, data: parsed.data };
};

export const requestJoinSchoolAction = createMutationAction<
    SchoolJoinCodeInput,
    Response,
    FormState
>({
    parse: getSchoolJoinCodeInput,
    mutate: ({ code }) =>
        api.post(schoolsApiPaths.joinRequests.format(), { code }),
    isSuccess: responseSucceeded,
    // Without this, both screens that render this form kept
    // their empty "no schools" state until the next unrelated navigation, so
    // a pending request had no visible sign that it existed.
    revalidate: () => [
        schoolRoutes.list.format(),
        dashboardRoutes.profileConnections.format(),
    ],
    failure: async ({ result }) => ({
        success: false,
        message: await parseApiErrorMessage(
            result,
            REQUEST_JOIN_SCHOOL_ERROR_MESSAGE,
        ),
    }),
    success: ({ result }) => ({
        success: true,
        message:
            result.status === 200
                ? 'Prośba została już wcześniej wysłana.'
                : 'Prośba została wysłana.',
        description: 'Szkoła zobaczy ją na liście oczekujących pracowników.',
    }),
    invalidMessage: 'Niepoprawny kod szkoły.',
    errorMessage: REQUEST_JOIN_SCHOOL_ERROR_MESSAGE,
    logLabel: 'requestJoinSchoolAction',
});
