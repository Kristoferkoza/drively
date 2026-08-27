'use server';

import { createMutationAction, type ValidationResult } from '@/lib/actions';
import { createFieldGetter } from '@/lib/form';
import { schoolRoutes } from '@/lib/routes';
import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import type { FormState } from '@/types/formState';

import {
    studentLeadDeleteSchema,
    studentLeadStatusSchema,
} from './student-lead-schemas';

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

/**
 * Erase one inquiry on the request of the person who left it (QA-WEB-052).
 *
 * Independent of the status buttons above and of the 24-month retention job:
 * this removes the row itself, not its status, and does so immediately.
 */
export const deleteStudentLead = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: (
            data: FormData,
        ): ValidationResult<{ schoolSlug: string; leadUuid: string }> => {
            const getField = createFieldGetter(data);
            const parsed = studentLeadDeleteSchema.safeParse({
                schoolSlug: getField('schoolSlug'),
                leadUuid: getField('leadUuid'),
            });
            if (!parsed.success) return { success: false };
            return { success: true, data: parsed.data };
        },
        mutate: async ({ schoolSlug, leadUuid }) => {
            const response = await api.del(
                schoolsApiPaths.membershipStudentLead.format({
                    schoolSlug,
                    leadUuid,
                }),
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
        success: () => ({
            success: true,
            message: 'Usunięto zapytanie i jego dane.',
        }),
        invalidMessage: 'Nieprawidłowe dane zapytania.',
        errorMessage: 'Nie udało się usunąć zapytania.',
        logLabel: 'deleteStudentLead',
    });

    return mutation(_prev, formData);
};
