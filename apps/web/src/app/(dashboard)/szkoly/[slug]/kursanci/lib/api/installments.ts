import 'server-only';

import { api, query } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import { readMutation, type MutationResult } from '@/server/read-mutation';

import {
    rawCourseInstallmentSummarySchema,
    type CourseInstallmentSummary,
} from '../schemas/installment';

export const getSchoolStudentInstallments = async (
    schoolSlug: string,
    courseUuid: string,
): Promise<CourseInstallmentSummary | null> => {
    return query(
        schoolsApiPaths.membershipStudentInstallments.format({
            schoolSlug,
            courseUuid,
        }),
        rawCourseInstallmentSummarySchema,
        { nullableStatuses: [403, 404] },
    );
};

export const addSchoolStudentInstallment = async (
    schoolSlug: string,
    courseUuid: string,
    input: { amount: number; dueOn: string; note?: string },
): Promise<MutationResult<'saved'>> => {
    const response = await api.post(
        schoolsApiPaths.membershipStudentInstallments.format({
            schoolSlug,
            courseUuid,
        }),
        input,
    );

    return readMutation(response, {
        key: 'saved',
        fallbackMessage: 'Nie udało się zapisać raty.',
        failureCode: 'SCHOOL_STUDENT_INSTALLMENT_ADD_FAILED',
    });
};

export const updateSchoolStudentInstallment = async (
    schoolSlug: string,
    courseUuid: string,
    installmentUuid: string,
    input: { amount: number; dueOn: string; note?: string },
): Promise<MutationResult<'saved'>> => {
    const response = await api.patch(
        schoolsApiPaths.membershipStudentInstallment.format({
            schoolSlug,
            courseUuid,
            installmentUuid,
        }),
        input,
    );

    return readMutation(response, {
        key: 'saved',
        fallbackMessage: 'Nie udało się poprawić raty.',
        failureCode: 'SCHOOL_STUDENT_INSTALLMENT_UPDATE_FAILED',
    });
};

export const deleteSchoolStudentInstallment = async (
    schoolSlug: string,
    courseUuid: string,
    installmentUuid: string,
): Promise<MutationResult<'deleted'>> => {
    const response = await api.del(
        schoolsApiPaths.membershipStudentInstallment.format({
            schoolSlug,
            courseUuid,
            installmentUuid,
        }),
    );

    return readMutation(response, {
        key: 'deleted',
        fallbackMessage: 'Nie udało się usunąć raty.',
        failureCode: 'SCHOOL_STUDENT_INSTALLMENT_DELETE_FAILED',
    });
};

export const markSchoolStudentInstallmentPaid = async (
    schoolSlug: string,
    courseUuid: string,
    installmentUuid: string,
): Promise<MutationResult<'paid'>> => {
    const response = await api.post(
        schoolsApiPaths.membershipStudentInstallmentPayment.format({
            schoolSlug,
            courseUuid,
            installmentUuid,
        }),
        {},
    );

    return readMutation(response, {
        key: 'paid',
        fallbackMessage: '',
        failureCode: 'SCHOOL_STUDENT_INSTALLMENT_MARK_PAID_FAILED',
    });
};

export const unmarkSchoolStudentInstallmentPaid = async (
    schoolSlug: string,
    courseUuid: string,
    installmentUuid: string,
): Promise<MutationResult<'unpaid'>> => {
    const response = await api.del(
        schoolsApiPaths.membershipStudentInstallmentPayment.format({
            schoolSlug,
            courseUuid,
            installmentUuid,
        }),
    );

    return readMutation(response, {
        key: 'unpaid',
        fallbackMessage: '',
        failureCode: 'SCHOOL_STUDENT_INSTALLMENT_UNMARK_PAID_FAILED',
    });
};
