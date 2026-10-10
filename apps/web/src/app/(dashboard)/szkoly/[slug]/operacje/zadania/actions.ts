'use server';

import { createMutationAction, type ValidationResult } from '@/lib/actions';
import { createFieldGetter } from '@/lib/form';
import { toValidationResult } from '@/lib/forms/to-validation-result';
import { schoolRoutes } from '@/lib/routes';
import type { FormState } from '@/types/form-state';

import { createSchoolOfficeTask, updateSchoolOfficeTaskDone } from '../lib/api';
import {
    officeTaskFormSchema,
    officeTaskToggleSchema,
} from './office-task-schemas';

const revalidateTasks = (schoolSlug: string) => [
    schoolRoutes.operationsTab.format({ schoolSlug, tab: 'zadania' }),
];

/** Add a task the office agreed to do. */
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
            return toValidationResult(parsed);
        },
        mutate: ({ schoolSlug, title, note, dueOn, branchUuid }) =>
            createSchoolOfficeTask(schoolSlug, {
                title,
                note,
                dueOn: dueOn || null,
                branchUuid: branchUuid || null,
            }),
        isSuccess: (result) => Boolean(result.saved),
        failure: ({ result }) => ({
            success: false,
            message: result.errorMessage ?? 'Nie udało się dodać zadania.',
        }),
        revalidate: ({ input }) => revalidateTasks(input.schoolSlug),
        success: () => ({ success: true, message: 'Zadanie zostało dodane.' }),
        invalidMessage: 'Napisz, co trzeba zrobić.',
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
            return toValidationResult(parsed);
        },
        mutate: ({ schoolSlug, taskUuid, done }) =>
            updateSchoolOfficeTaskDone(schoolSlug, taskUuid, done === '1'),
        isSuccess: (result) => Boolean(result.saved),
        failure: ({ result }) => ({
            success: false,
            message: result.errorMessage ?? 'Nie udało się zapisać zadania.',
        }),
        revalidate: ({ input }) => revalidateTasks(input.schoolSlug),
        success: () => ({ success: true, message: 'Zapisano zadanie.' }),
        invalidMessage: 'Nieprawidłowe dane zadania.',
        errorMessage: 'Nie udało się zapisać zadania.',
        logLabel: 'toggleOfficeTask',
    });

    return mutation(_prev, formData);
};
