'use server';

import { createMutationAction, type ValidationResult } from '@/lib/actions';
import { courseDocumentUploadSchema } from '@/lib/course-readiness/schemas';
import { schoolRoutes } from '@/lib/routes';
import type { FormState } from '@/types/formState';

import {
    updateSchoolCourseDocumentService,
    uploadSchoolCourseDocumentFileService,
} from './api';
import {
    schoolCourseDocumentUpdateSchema,
    type SchoolCourseDocumentUpdateInput,
} from './schemas';

const INVALID_DATA_MESSAGE = 'Nieprawidłowe dane dokumentu.';
const UNEXPECTED_ERROR_MESSAGE = 'Wystąpił nieoczekiwany błąd serwera.';

const getDocumentUpdateInput = (formData: FormData) =>
    schoolCourseDocumentUpdateSchema.safeParse({
        schoolUuid: formData.get('schoolUuid'),
        documentUuid: formData.get('documentUuid'),
        status: formData.get('status'),
        documentNumber: String(formData.get('documentNumber') ?? ''),
        note: String(formData.get('note') ?? ''),
    });

const getDocumentPaths = (
    schoolUuid: string,
    enrollmentUuid?: string,
): string[] => [
    schoolRoutes.dashboard.format({ schoolUuid }),
    schoolRoutes.documents.format({ schoolUuid }),
    schoolRoutes.students.format({ schoolUuid }),
    ...(enrollmentUuid
        ? [
              schoolRoutes.student.format({
                  schoolUuid,
                  courseUuid: enrollmentUuid,
              }),
          ]
        : []),
];

const updateSchoolCourseDocumentMutation = createMutationAction<
    SchoolCourseDocumentUpdateInput,
    Awaited<ReturnType<typeof updateSchoolCourseDocumentService>>,
    FormState
>({
    parse: getDocumentUpdateInput,
    mutate: updateSchoolCourseDocumentService,
    isSuccess: (result) => result.success && Boolean(result.data),
    failure: ({ result }) => ({
        success: false,
        message: result.error?.message ?? UNEXPECTED_ERROR_MESSAGE,
    }),
    revalidate: ({ input, result }) =>
        getDocumentPaths(input.schoolUuid, result.data?.enrollmentUuid),
    success: () => ({
        success: true,
        message: 'Status dokumentu został zaktualizowany.',
    }),
    invalidMessage: INVALID_DATA_MESSAGE,
    errorMessage: UNEXPECTED_ERROR_MESSAGE,
    logLabel: 'updateSchoolCourseDocument',
});

export const updateSchoolCourseDocument = async (
    previousState: FormState,
    formData: FormData,
): Promise<FormState> =>
    updateSchoolCourseDocumentMutation(previousState, formData);

interface DocumentUploadInput {
    documentUuid: string;
    payload: FormData;
}

const getDocumentUploadInput = (
    formData: FormData,
): ValidationResult<DocumentUploadInput> => {
    const parsed = courseDocumentUploadSchema.safeParse({
        documentUuid: formData.get('documentUuid'),
        file: formData.get('file'),
    });

    if (!parsed.success) {
        return { success: false };
    }

    const payload = new FormData();
    payload.set('file', parsed.data.file);

    return {
        success: true,
        data: { documentUuid: parsed.data.documentUuid, payload },
    };
};

export const uploadSchoolCourseDocument = async (
    schoolUuid: string,
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: getDocumentUploadInput,
        mutate: ({ documentUuid, payload }) =>
            uploadSchoolCourseDocumentFileService(
                schoolUuid,
                documentUuid,
                payload,
            ),
        isSuccess: (result) => result.success && Boolean(result.data),
        failure: ({ result }) => ({
            success: false,
            message:
                result.error?.message ?? 'Nie udało się przesłać dokumentu.',
        }),
        revalidate: ({ result }) =>
            getDocumentPaths(schoolUuid, result.data?.enrollmentUuid),
        success: () => ({
            success: true,
            message: 'Dokument został przesłany do weryfikacji.',
        }),
        invalidMessage: 'Wybierz plik dokumentu.',
        errorMessage: 'Nie udało się przesłać dokumentu.',
        logLabel: 'uploadSchoolCourseDocument',
    });

    return mutation(_prev, formData);
};
