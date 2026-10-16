'use server';

import {
    createMutationAction,
    responseSucceeded,
    runMutationAction,
} from '@/lib/actions';
import { parseApiErrorMessage } from '@/lib/api-errors';
import { getStringValue } from '@/lib/forms/form-data';
import { schoolRoutes } from '@/lib/routes';
import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import type { FormState } from '@/types/form-state';

import { schoolBranchCreateSchema } from './schemas';

const branchPaths = (schoolSlug: string) => [
    schoolRoutes.schoolBranches.format({ schoolSlug }),
];

export const createSchoolBranchAction = createMutationAction({
    parse: (formData) => {
        const parsed = schoolBranchCreateSchema.safeParse({
            schoolSlug: getStringValue(formData, 'schoolSlug'),
            name: getStringValue(formData, 'name'),
            street: getStringValue(formData, 'street'),
            postalCode: getStringValue(formData, 'postalCode'),
            city: getStringValue(formData, 'city'),
        });

        if (!parsed.success) {
            return {
                success: false as const,
                message: 'Sprawdź dane oddziału.',
            };
        }

        return { success: true as const, data: parsed.data };
    },
    mutate: (input) =>
        api.post(
            schoolsApiPaths.membershipBranches.format({
                schoolSlug: input.schoolSlug,
            }),
            {
                name: input.name,
                street: input.street,
                postalCode: input.postalCode,
                city: input.city,
            },
        ),
    isSuccess: responseSucceeded,
    // A taken name or a postal code in the wrong shape is the backend's sentence about that field.
    failure: async ({ result }) => ({
        success: false,
        message: await parseApiErrorMessage(
            result,
            'Nie udało się dodać oddziału.',
        ),
    }),
    revalidate: ({ input }) => branchPaths(input.schoolSlug),
    success: () => ({ success: true, message: 'Oddział został dodany.' }),
    errorMessage: 'Nie udało się dodać oddziału.',
    logLabel: 'createSchoolBranchAction',
});

// Deactivation, not deletion: lessons, vehicles and enrolments point at
// branches with PROTECT, so removing one would either fail or take history
// with it. The server refuses the default branch outright.
export const deactivateSchoolBranchAction = async (
    schoolSlug: string,
    branchUuid: string,
): Promise<FormState> =>
    runMutationAction({
        mutate: () =>
            api.del(
                schoolsApiPaths.membershipBranchDetail.format({
                    schoolSlug,
                    branchUuid,
                }),
            ),
        isSuccess: responseSucceeded,
        failure: async (response) => ({
            success: false,
            message: await parseApiErrorMessage(
                response,
                'Nie udało się wyłączyć oddziału.',
            ),
        }),
        revalidate: () => branchPaths(schoolSlug),
        success: () => ({
            success: true,
            message: 'Oddział został wyłączony.',
        }),
        errorMessage: 'Nie udało się wyłączyć oddziału.',
        logLabel: 'deactivateSchoolBranchAction',
    });
