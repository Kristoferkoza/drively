'use server';

import {
    createMutationAction,
    runMutationAction,
    type ValidationResult,
} from '@/lib/actions';
import { courseDocumentUploadSchema } from '@/lib/course-readiness/schemas';
import { schoolRoutes } from '@/lib/routes';
import type { FormState } from '@/types/formState';

import {
    deleteSchoolCourseDocumentAttachmentService,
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
        message: result.error?.message ?? UNEXPECTED_ERROR_MESSAGE,
    }),
    revalidate: ({ input, result }) =>
        getDocumentPaths(input.schoolSlug, result.data?.enrollmentUuid),
    success: () => ({
        success: true,
        message: 'Status dokumentu został zaktualizowany.',
    }),
    invalidMessage: INVALID_DATA_MESSAGE,
    errorMessage: UNEXPECTED_ERROR_MESSAGE,
    logLabel: 'updateSchoolCourseDocument',
});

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
    schoolSlug: string,
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: getDocumentUploadInput,
        mutate: ({ documentUuid, payload }) =>
            uploadSchoolCourseDocumentFileService(
                schoolSlug,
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
            getDocumentPaths(schoolSlug, result.data?.enrollmentUuid),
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

export const deleteSchoolCourseDocumentAttachment = async (
    schoolSlug: string,
    documentUuid: string,
    attachmentUuid: string,
): Promise<FormState> => {
    return runMutationAction({
        mutate: () =>
            deleteSchoolCourseDocumentAttachmentService(
                schoolSlug,
                documentUuid,
                attachmentUuid,
            ),
        isSuccess: (result) => result.success && Boolean(result.data),
        failure: (result) => ({
            success: false,
            message:
                result.error?.message ?? 'Nie udało się usunąć załącznika.',
        }),
        revalidate: (result) =>
            getDocumentPaths(schoolSlug, result.data?.enrollmentUuid),
        success: () => ({
            success: true,
            message: 'Załącznik został usunięty.',
        }),
        errorMessage: 'Nie udało się usunąć załącznika.',
        logLabel: 'deleteSchoolCourseDocumentAttachment',
    });
};
