'use server';

import {
    createMutationAction,
    revalidatePaths,
    type ValidationResult,
} from '@/lib/actions';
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
// QA-WEB-068: what the backend answers when `expectedUpdatedAt` no longer
// matches the row (someone else's edit landed first).
const UPDATE_CONFLICT_STATUS = 409;

const getExamInput = (formData: FormData) =>
    courseExamWriteSchema.safeParse({
        schoolSlug: formData.get('schoolSlug'),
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
        examinerUuid: formData.get('examinerUuid') || undefined,
        courseScope: String(formData.get('courseScope') ?? ''),
        expectedUpdatedAt: formData.get('expectedUpdatedAt') || undefined,
    });

const getExamCreateInput = (
    formData: FormData,
): ValidationResult<CourseExamWriteInput & { schoolSlug: string }> => {
    const validatedFields = getExamInput(formData);
    if (!validatedFields.success || !validatedFields.data.schoolSlug) {
        return { success: false };
    }

    return {
        success: true,
        data: validatedFields.data as CourseExamWriteInput & {
            schoolSlug: string;
        },
    };
};

const getExamUpdateInput = (
    formData: FormData,
): ValidationResult<
    CourseExamWriteInput & { schoolSlug: string; examUuid: string }
> => {
    const validatedFields = getExamInput(formData);
    if (
        !validatedFields.success ||
        !validatedFields.data.schoolSlug ||
        !validatedFields.data.examUuid
    ) {
        return { success: false };
    }

    return {
        success: true,
        data: validatedFields.data as CourseExamWriteInput & {
            schoolSlug: string;
            examUuid: string;
        },
    };
};

const getExamPaths = (
    schoolSlug: string,
    enrollmentUuid?: string,
): string[] => [
    schoolRoutes.dashboard.format({ schoolSlug }),
    schoolRoutes.exams.format({ schoolSlug }),
    ...(enrollmentUuid
        ? [
              schoolRoutes.student.format({
                  schoolSlug,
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

export const createSchoolCourseExam = createMutationAction<
    CourseExamWriteInput & { schoolSlug: string },
    Awaited<ReturnType<typeof createSchoolCourseExamService>>,
    FormState
>({
    parse: getExamCreateInput,
    mutate: createSchoolCourseExamService,
    isSuccess: schoolCourseExamSaved,
    revalidate: ({ input, result }) =>
        getExamPaths(input.schoolSlug, result.data?.enrollmentUuid),
    failure: ({ result }) => ({
        success: false,
        message: getExamMutationErrorMessage(result),
    }),
    success: () => ({ success: true, message: 'Egzamin został dodany.' }),
    invalidMessage: INVALID_DATA_MESSAGE,
    errorMessage: UNEXPECTED_ERROR_MESSAGE,
    logLabel: 'createSchoolCourseExam',
});

export const updateSchoolCourseExam = createMutationAction<
    CourseExamWriteInput & { schoolSlug: string; examUuid: string },
    Awaited<ReturnType<typeof updateSchoolCourseExamService>>,
    FormState
>({
    parse: getExamUpdateInput,
    mutate: updateSchoolCourseExamService,
    isSuccess: schoolCourseExamSaved,
    revalidate: ({ input, result }) =>
        getExamPaths(input.schoolSlug, result.data?.enrollmentUuid),
    failure: ({ input, result }) => {
        // QA-WEB-068: a conflict means someone else's edit already landed, so
        // the cached list/detail pages are stale too. Revalidating here (not
        // just on success) is what lets a reopened dialog show that edit
        // instead of 409-ing forever against the same expired expectation.
        if (result.status === UPDATE_CONFLICT_STATUS) {
            revalidatePaths(
                getExamPaths(input.schoolSlug, input.enrollmentUuid),
            );
        }
        return {
            success: false,
            message: getExamMutationErrorMessage(result),
        };
    },
    success: () => ({
        success: true,
        message: 'Egzamin został zaktualizowany.',
    }),
    invalidMessage: INVALID_DATA_MESSAGE,
    errorMessage: UNEXPECTED_ERROR_MESSAGE,
    logLabel: 'updateSchoolCourseExam',
});
