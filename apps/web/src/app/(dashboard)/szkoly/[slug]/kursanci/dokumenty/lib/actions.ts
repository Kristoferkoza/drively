'use server';

import { createMutationAction } from '@/lib/actions';
import { UNEXPECTED_SERVER_ERROR } from '@/lib/errors';
import { schoolRoutes } from '@/lib/routes';
import type { FormState } from '@/types/form-state';

import { updateSchoolCourseDocumentService } from './api';
import {
    schoolCourseDocumentUpdateSchema,
    type SchoolCourseDocumentUpdateInput,
} from './schemas';

const INVALID_DATA_MESSAGE = 'Nieprawidłowe dane dokumentu.';

const getDocumentUpdateInput = (formData: FormData) =>
    schoolCourseDocumentUpdateSchema.safeParse({
        schoolSlug: formData.get('schoolSlug'),
        documentUuid: formData.get('documentUuid'),
        status: formData.get('status'),
        documentNumber: String(formData.get('documentNumber') ?? ''),
        note: String(formData.get('note') ?? ''),
    });

const getDocumentPaths = (
    schoolSlug: string,
    enrollmentUuid?: string,
): string[] => [
    schoolRoutes.dashboard.format({ schoolSlug }),
    schoolRoutes.documents.format({ schoolSlug }),
    schoolRoutes.students.format({ schoolSlug }),
    ...(enrollmentUuid
        ? [
              schoolRoutes.student.format({
                  schoolSlug,
                  courseUuid: enrollmentUuid,
              }),
          ]
        : []),
];

export const updateSchoolCourseDocument = createMutationAction<
    SchoolCourseDocumentUpdateInput,
    Awaited<ReturnType<typeof updateSchoolCourseDocumentService>>,
    FormState
>({
    parse: getDocumentUpdateInput,
    mutate: updateSchoolCourseDocumentService,
    isSuccess: (result) => result.success && Boolean(result.data),
    failure: ({ result }) => ({
        success: false,
        message: result.error?.message ?? UNEXPECTED_SERVER_ERROR,
    }),
    revalidate: ({ input, result }) =>
        getDocumentPaths(input.schoolSlug, result.data?.enrollmentUuid),
    success: () => ({
        success: true,
        message: 'Status dokumentu został zaktualizowany.',
    }),
    invalidMessage: INVALID_DATA_MESSAGE,
    errorMessage: UNEXPECTED_SERVER_ERROR,
    logLabel: 'updateSchoolCourseDocument',
});
