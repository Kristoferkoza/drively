'use server';

import { createMutationAction, type ValidationResult } from '@/lib/actions';
import { courseExamWriteSchema } from '@/lib/course-exams/schemas';
import type { CourseExamWriteInput } from '@/lib/course-exams/schemas';
import { schoolRoutes } from '@/lib/routes';
import type { FormState } from '@/types/formState';

import {
    createSchoolCourseExamService,
    updateSchoolCourseExamService,
} from './api';

const INVALID_DATA_MESSAGE = 'Nieprawidłowe dane egzaminu.';
const UNEXPECTED_ERROR_MESSAGE = 'Nie udało się zapisać egzaminu.';

const getExamInput = (formData: FormData) =>
    courseExamWriteSchema.safeParse({
        schoolUuid: formData.get('schoolUuid'),
        examUuid: formData.get('examUuid') || undefined,
        enrollmentUuid: formData.get('enrollmentUuid') || undefined,
        examKind: formData.get('examKind'),
        examType: formData.get('examType'),
        status: formData.get('status'),
        scheduledDate: String(formData.get('scheduledDate') ?? ''),
        scheduledTime: String(formData.get('scheduledTime') ?? ''),
        theoryPoints: formData.get('theoryPoints'),
        practicePassed: formData.get('practicePassed'),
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
    schoolRoutes.dashboard.format({ schoolUuid }),
    schoolRoutes.exams.format({ schoolUuid }),
    ...(enrollmentUuid
        ? [
              schoolRoutes.student.format({
                  schoolUuid,
                  courseUuid: enrollmentUuid,
              }),
          ]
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

const createSchoolCourseExamMutation = createMutationAction<
    CourseExamWriteInput & { schoolUuid: string },
    Awaited<ReturnType<typeof createSchoolCourseExamService>>,
    FormState
>({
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

const updateSchoolCourseExamMutation = createMutationAction<
    CourseExamWriteInput & { schoolUuid: string; examUuid: string },
    Awaited<ReturnType<typeof updateSchoolCourseExamService>>,
    FormState
>({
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

export const createSchoolCourseExam = async (
    previousState: FormState,
    formData: FormData,
): Promise<FormState> =>
    createSchoolCourseExamMutation(previousState, formData);

export const updateSchoolCourseExam = async (
    previousState: FormState,
    formData: FormData,
): Promise<FormState> =>
    updateSchoolCourseExamMutation(previousState, formData);
