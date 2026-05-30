'use server';

import { createMutationAction, type ValidationResult } from '@/lib/actions';
import { courseExamWriteSchema } from '@/lib/course-exams/schemas';
import type { CourseExamWriteInput } from '@/lib/course-exams/schemas';

import {
    createSchoolCourseExamService,
    updateSchoolCourseExamService,
} from './api';

const INVALID_DATA_MESSAGE = 'Nieprawidłowe dane egzaminu.';
const UNEXPECTED_ERROR_MESSAGE = 'Nie udało się zapisać egzaminu.';

const parseOptionalNumber = (
    value: FormDataEntryValue | null,
): number | null => {
    const text = String(value ?? '').trim();
    if (!text) return null;
    const numberValue = Number(text);
    return Number.isFinite(numberValue) ? numberValue : null;
};

const parseOptionalBoolean = (
    value: FormDataEntryValue | null,
): boolean | null => {
    const text = String(value ?? '').trim();
    if (!text) return null;
    if (text === 'true') return true;
    if (text === 'false') return false;
    return null;
};

const getExamInput = (formData: FormData) =>
    courseExamWriteSchema.safeParse({
        schoolUuid: formData.get('schoolUuid'),
        examUuid: formData.get('examUuid') || undefined,
        enrollmentUuid: formData.get('enrollmentUuid') || undefined,
        examKind: formData.get('examKind'),
        examType: formData.get('examType'),
        status: formData.get('status'),
        scheduledAt: String(formData.get('scheduledAt') ?? ''),
        theoryPoints: parseOptionalNumber(formData.get('theoryPoints')),
        practicePassed: parseOptionalBoolean(formData.get('practicePassed')),
        resultNote: String(formData.get('resultNote') ?? ''),
    });

const getExamCreateInput = (
    formData: FormData,
): ValidationResult<CourseExamWriteInput & { schoolUuid: string }> => {
    const validatedFields = getExamInput(formData);
    if (!validatedFields.success || !validatedFields.data.schoolUuid) {
        return { success: false };
    }

    return {
        success: true,
        data: validatedFields.data as CourseExamWriteInput & {
            schoolUuid: string;
        },
    };
};

const getExamUpdateInput = (
    formData: FormData,
): ValidationResult<
    CourseExamWriteInput & { schoolUuid: string; examUuid: string }
> => {
    const validatedFields = getExamInput(formData);
    if (
        !validatedFields.success ||
        !validatedFields.data.schoolUuid ||
        !validatedFields.data.examUuid
    ) {
        return { success: false };
    }

    return {
        success: true,
        data: validatedFields.data as CourseExamWriteInput & {
            schoolUuid: string;
            examUuid: string;
        },
    };
};

const getExamPaths = (
    schoolUuid: string,
    enrollmentUuid?: string,
): string[] => [
    `/szkoly/${schoolUuid}`,
    `/szkoly/${schoolUuid}/egzaminy`,
    ...(enrollmentUuid
        ? [`/szkoly/${schoolUuid}/kursanci/${enrollmentUuid}`]
        : []),
];

const schoolCourseExamSaved = <TData>(result: {
    success: boolean;
    data?: TData;
}) => {
    return result.success && Boolean(result.data);
};

const getExamMutationErrorMessage = (result: {
    error?: { message: string };
}): string => result.error?.message ?? UNEXPECTED_ERROR_MESSAGE;

export const createSchoolCourseExam = createMutationAction({
    parse: getExamCreateInput,
    mutate: createSchoolCourseExamService,
    isSuccess: schoolCourseExamSaved,
    revalidate: ({ input, result }) =>
        getExamPaths(input.schoolUuid, result.data?.enrollmentUuid),
    failure: ({ result }) => ({
        success: false,
        message: getExamMutationErrorMessage(result),
    }),
    success: () => ({ success: true, message: 'Egzamin został dodany.' }),
    invalidMessage: INVALID_DATA_MESSAGE,
    errorMessage: UNEXPECTED_ERROR_MESSAGE,
    logLabel: 'createSchoolCourseExam',
});

export const updateSchoolCourseExam = createMutationAction({
    parse: getExamUpdateInput,
    mutate: updateSchoolCourseExamService,
    isSuccess: schoolCourseExamSaved,
    revalidate: ({ input, result }) =>
        getExamPaths(input.schoolUuid, result.data?.enrollmentUuid),
    failure: ({ result }) => ({
        success: false,
        message: getExamMutationErrorMessage(result),
    }),
    success: () => ({
        success: true,
        message: 'Egzamin został zaktualizowany.',
    }),
    invalidMessage: INVALID_DATA_MESSAGE,
    errorMessage: UNEXPECTED_ERROR_MESSAGE,
    logLabel: 'updateSchoolCourseExam',
});
