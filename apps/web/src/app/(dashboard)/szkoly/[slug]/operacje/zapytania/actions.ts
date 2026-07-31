'use server';

import { createMutationAction, type ValidationResult } from '@/lib/actions';
import { createFieldGetter } from '@/lib/form';
import { schoolRoutes } from '@/lib/routes';
import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import type { FormState } from '@/types/formState';

import { studentLeadStatusSchema } from './student-lead-schemas';

/** Move one inquiry through the queue (L26-MKT-01). */
export const setStudentLeadStatus = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: (
            data: FormData,
        ): ValidationResult<{
            schoolSlug: string;
            leadUuid: string;
            status: string;
        }> => {
            const getField = createFieldGetter(data);
            const parsed = studentLeadStatusSchema.safeParse({
                schoolSlug: getField('schoolSlug'),
                leadUuid: getField('leadUuid'),
                status: getField('status'),
            });
            if (!parsed.success) return { success: false };
            return { success: true, data: parsed.data };
        },
        mutate: async ({ schoolSlug, leadUuid, status }) => {
            const response = await api.patch(
                schoolsApiPaths.membershipStudentLead.format({
                    schoolSlug,
                    leadUuid,
                }),
                { status },
            );
            return response.ok;
        },
        isSuccess: Boolean,
        revalidate: ({ input }) => [
            schoolRoutes.operationsTab.format({
                schoolSlug: input.schoolSlug,
                tab: 'zapytania',
            }),
        ],
        success: () => ({ success: true, message: 'Zapisano zapytanie.' }),
        invalidMessage: 'Nieprawidłowe dane zapytania.',
        errorMessage: 'Nie udało się zapisać zapytania.',
        logLabel: 'setStudentLeadStatus',
    });

    return mutation(_prev, formData);
};
