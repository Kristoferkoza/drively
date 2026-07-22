'use server';

import {
    createMutationAction,
    responseSucceeded,
    runMutationAction,
} from '@/lib/actions';
import { parseApiErrorMessage } from '@/lib/api-errors';
import { getStringValue } from '@/lib/forms/formData';
import { schoolRoutes } from '@/lib/routes';
import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import type { FormState } from '@/types/formState';

import { schoolBranchCreateSchema } from './schemas';

const branchPaths = (schoolUuid: string) => [
    schoolRoutes.schoolBranches.format({ schoolUuid }),
];

export const createSchoolBranchAction = createMutationAction({
    parse: (formData) => {
        const parsed = schoolBranchCreateSchema.safeParse({
            schoolUuid: getStringValue(formData, 'schoolUuid'),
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
                schoolUuid: input.schoolUuid,
            }),
            {
                name: input.name,
                street: input.street,
                postalCode: input.postalCode,
                city: input.city,
            },
        ),
    isSuccess: responseSucceeded,
    revalidate: ({ input }) => branchPaths(input.schoolUuid),
    success: () => ({ success: true, message: 'Oddział został dodany.' }),
    errorMessage: 'Nie udało się dodać oddziału.',
    logLabel: 'createSchoolBranchAction',
});

// Deactivation, not deletion: lessons, vehicles and enrolments point at
// branches with PROTECT, so removing one would either fail or take history
// with it. The server refuses the default branch outright.
export const deactivateSchoolBranchAction = async (
    schoolUuid: string,
    branchUuid: string,
): Promise<FormState> =>
    runMutationAction({
        mutate: () =>
            api.del(
                schoolsApiPaths.membershipBranchDetail.format({
                    schoolUuid,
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
        revalidate: () => branchPaths(schoolUuid),
        success: () => ({
            success: true,
            message: 'Oddział został wyłączony.',
        }),
        errorMessage: 'Nie udało się wyłączyć oddziału.',
        logLabel: 'deactivateSchoolBranchAction',
    });
