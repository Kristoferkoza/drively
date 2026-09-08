'use server';

import { createMutationAction, type ValidationResult } from '@/lib/actions';
import { createFieldGetter } from '@/lib/form';
import { schoolRoutes } from '@/lib/routes';
import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import type { FormState } from '@/types/formState';

import {
    officeTaskFormSchema,
    officeTaskToggleSchema,
} from './office-task-schemas';

const revalidateTasks = (schoolSlug: string) => [
    schoolRoutes.operationsTab.format({ schoolSlug, tab: 'zadania' }),
];

/** Add a task the office agreed to do (L26-OPS-04). */
export const createOfficeTask = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: (
            data: FormData,
        ): ValidationResult<{
            schoolSlug: string;
            title: string;
            note?: string;
            dueOn?: string;
            branchUuid?: string;
        }> => {
            const getField = createFieldGetter(data);
            const parsed = officeTaskFormSchema.safeParse({
                schoolSlug: getField('schoolSlug'),
                title: getField('title'),
                note: getField('note') ?? '',
                dueOn: getField('dueOn') ?? '',
                branchUuid: getField('branchUuid') ?? '',
            });
            if (!parsed.success) return { success: false };
            return { success: true, data: parsed.data };
        },
        mutate: async ({ schoolSlug, title, note, dueOn, branchUuid }) => {
            const response = await api.post(
                schoolsApiPaths.membershipOfficeTasks.format({ schoolSlug }),
                {
                    title,
                    note,
                    dueOn: dueOn || null,
                    branchUuid: branchUuid || null,
                },
            );
            return response.ok;
        },
        isSuccess: Boolean,
        revalidate: ({ input }) => revalidateTasks(input.schoolSlug),
        success: () => ({ success: true, message: 'Zadanie zostało dodane.' }),
        invalidMessage: 'Zadanie musi mieć tytuł.',
        errorMessage: 'Nie udało się dodać zadania.',
        logLabel: 'createOfficeTask',
    });

    return mutation(_prev, formData);
};

/** Close or reopen a task, the same action with a different argument. */
export const toggleOfficeTask = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: (
            data: FormData,
        ): ValidationResult<{
            schoolSlug: string;
            taskUuid: string;
            done: string;
        }> => {
            const getField = createFieldGetter(data);
            const parsed = officeTaskToggleSchema.safeParse({
                schoolSlug: getField('schoolSlug'),
                taskUuid: getField('taskUuid'),
                done: getField('done'),
            });
            if (!parsed.success) return { success: false };
            return { success: true, data: parsed.data };
        },
        mutate: async ({ schoolSlug, taskUuid, done }) => {
            const response = await api.patch(
                schoolsApiPaths.membershipOfficeTask.format({
                    schoolSlug,
                    taskUuid,
                }),
                { done: done === '1' },
            );
            return response.ok;
        },
        isSuccess: Boolean,
        revalidate: ({ input }) => revalidateTasks(input.schoolSlug),
        success: () => ({ success: true, message: 'Zapisano zadanie.' }),
        invalidMessage: 'Nieprawidłowe dane zadania.',
        errorMessage: 'Nie udało się zapisać zadania.',
        logLabel: 'toggleOfficeTask',
    });

    return mutation(_prev, formData);
};
