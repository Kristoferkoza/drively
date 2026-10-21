'use server';

import { createMutationAction, type ValidationResult } from '@/lib/actions';
import { createFieldGetter } from '@/lib/form';
import { toValidationResult } from '@/lib/forms/to-validation-result';
import { schoolRoutes } from '@/lib/routes';
import type { FormState } from '@/types/form-state';

import {
    addSchoolStudentInstallment,
    deleteSchoolStudentInstallment,
    markSchoolStudentInstallmentPaid,
    unmarkSchoolStudentInstallmentPaid,
    updateSchoolStudentInstallment,
} from '../api/installments';
import {
    courseInstallmentCreateSchema,
    courseInstallmentTargetSchema,
    courseInstallmentUpdateSchema,
    type CourseInstallmentCreateInput,
    type CourseInstallmentTargetInput,
    type CourseInstallmentUpdateInput,
} from '../schemas/installment';

/** The office records what was agreed; an overdue instalment warns but never refuses to teach. */
export const addStudentInstallment = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: (
            data: FormData,
        ): ValidationResult<CourseInstallmentCreateInput> => {
            const getField = createFieldGetter(data);
            const parsed = courseInstallmentCreateSchema.safeParse({
                schoolSlug: getField('schoolSlug'),
                courseUuid: getField('courseUuid'),
                amount: getField('amount') ?? '',
                dueOn: getField('dueOn'),
                note: getField('note') ?? '',
            });
            return toValidationResult(parsed);
        },
        mutate: ({ schoolSlug, courseUuid, amount, dueOn, note }) =>
            addSchoolStudentInstallment(schoolSlug, courseUuid, {
                amount,
                dueOn,
                note,
            }),
        isSuccess: (result) => Boolean(result.saved),
        revalidate: ({ input }) => [schoolRoutes.student.format(input)],
        success: () => ({ success: true, message: 'Rata została zapisana.' }),
        failure: ({ result }) => ({
            success: false,
            message:
                result.errorMessage ??
                'Nie udało się zapisać raty. Spróbuj ponownie za chwilę.',
        }),
        invalidMessage: 'Podaj kwotę raty i termin płatności.',
        errorMessage: 'Nie udało się zapisać raty. Spróbuj ponownie za chwilę.',
        logLabel: 'addStudentInstallment',
    });

    return mutation(_prev, formData);
};

const getInstallmentTargetInput = (
    formData: FormData,
): ValidationResult<CourseInstallmentTargetInput> => {
    const getField = createFieldGetter(formData);
    const parsed = courseInstallmentTargetSchema.safeParse({
        schoolSlug: getField('schoolSlug'),
        courseUuid: getField('courseUuid'),
        installmentUuid: getField('installmentUuid'),
    });
    return toValidationResult(parsed);
};

/** Record that an agreed instalment was actually paid. */
export const markStudentInstallmentPaid = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: getInstallmentTargetInput,
        mutate: ({ schoolSlug, courseUuid, installmentUuid }) =>
            markSchoolStudentInstallmentPaid(
                schoolSlug,
                courseUuid,
                installmentUuid,
            ),
        isSuccess: (result) => Boolean(result.paid),
        revalidate: ({ input }) => [schoolRoutes.student.format(input)],
        success: () => ({
            success: true,
            message: 'Rata oznaczona jako opłacona.',
        }),
        invalidMessage: 'Nieprawidłowe dane raty.',
        errorMessage:
            'Nie udało się oznaczyć raty jako opłaconej. Spróbuj ponownie za chwilę.',
        logLabel: 'markStudentInstallmentPaid',
    });

    return mutation(_prev, formData);
};

/** Nothing to validate beyond which instalment: the office may say a confirmation was wrong. */
export const unmarkStudentInstallmentPaid = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: getInstallmentTargetInput,
        mutate: ({ schoolSlug, courseUuid, installmentUuid }) =>
            unmarkSchoolStudentInstallmentPaid(
                schoolSlug,
                courseUuid,
                installmentUuid,
            ),
        isSuccess: (result) => Boolean(result.unpaid),
        revalidate: ({ input }) => [schoolRoutes.student.format(input)],
        success: () => ({
            success: true,
            message: 'Wpłata została cofnięta.',
        }),
        invalidMessage: 'Nieprawidłowe dane raty.',
        errorMessage:
            'Nie udało się cofnąć wpłaty. Spróbuj ponownie za chwilę.',
        logLabel: 'unmarkStudentInstallmentPaid',
    });

    return mutation(_prev, formData);
};

/** Refused by the backend once paid, and the message says so rather than the edit silently vanishing. */
export const updateStudentInstallment = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: (
            data: FormData,
        ): ValidationResult<CourseInstallmentUpdateInput> => {
            const getField = createFieldGetter(data);
            const parsed = courseInstallmentUpdateSchema.safeParse({
                schoolSlug: getField('schoolSlug'),
                courseUuid: getField('courseUuid'),
                installmentUuid: getField('installmentUuid'),
                amount: getField('amount') ?? '',
                dueOn: getField('dueOn'),
                note: getField('note') ?? '',
            });
            return toValidationResult(parsed);
        },
        mutate: ({
            schoolSlug,
            courseUuid,
            installmentUuid,
            amount,
            dueOn,
            note,
        }) =>
            updateSchoolStudentInstallment(
                schoolSlug,
                courseUuid,
                installmentUuid,
                {
                    amount,
                    dueOn,
                    note,
                },
            ),
        isSuccess: (result) => Boolean(result.saved),
        revalidate: ({ input }) => [schoolRoutes.student.format(input)],
        success: () => ({ success: true, message: 'Rata została poprawiona.' }),
        failure: ({ result }) => ({
            success: false,
            message:
                result.errorMessage ??
                'Nie udało się poprawić raty. Spróbuj ponownie za chwilę.',
        }),
        invalidMessage: 'Podaj kwotę raty i termin płatności.',
        errorMessage:
            'Nie udało się poprawić raty. Spróbuj ponownie za chwilę.',
        logLabel: 'updateStudentInstallment',
    });

    return mutation(_prev, formData);
};

/** Refused once the instalment is paid: the row is then a financial record, not a draft. */
export const deleteStudentInstallment = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: getInstallmentTargetInput,
        mutate: ({ schoolSlug, courseUuid, installmentUuid }) =>
            deleteSchoolStudentInstallment(
                schoolSlug,
                courseUuid,
                installmentUuid,
            ),
        isSuccess: (result) => Boolean(result.deleted),
        revalidate: ({ input }) => [schoolRoutes.student.format(input)],
        success: () => ({ success: true, message: 'Rata została usunięta.' }),
        failure: ({ result }) => ({
            success: false,
            message:
                result.errorMessage ??
                'Nie udało się usunąć raty. Spróbuj ponownie za chwilę.',
        }),
        invalidMessage: 'Nieprawidłowe dane raty.',
        errorMessage: 'Nie udało się usunąć raty. Spróbuj ponownie za chwilę.',
        logLabel: 'deleteStudentInstallment',
    });

    return mutation(_prev, formData);
};
