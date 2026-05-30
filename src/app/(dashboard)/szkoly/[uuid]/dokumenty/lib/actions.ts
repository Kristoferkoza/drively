'use server';

import { createMutationAction, type ValidationResult } from '@/lib/actions';
import type { FormState } from '@/types/formState';

import {
    updateSchoolCourseDocumentService,
    uploadSchoolCourseDocumentFileService,
} from './api';
import { schoolCourseDocumentUpdateSchema } from './schemas';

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
    `/szkoly/${schoolUuid}`,
    `/szkoly/${schoolUuid}/dokumenty`,
    `/szkoly/${schoolUuid}/kursanci`,
    ...(enrollmentUuid
        ? [`/szkoly/${schoolUuid}/kursanci/${enrollmentUuid}`]
        : []),
];

export const updateSchoolCourseDocument = createMutationAction({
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

const getUploadedFile = (formData: FormData): File | null => {
    const file = formData.get('file');
    if (!(file instanceof File) || file.size === 0) return null;
    return file;
};

interface DocumentUploadInput {
    documentUuid: string;
    payload: FormData;
}

const getDocumentUploadInput = (
    formData: FormData,
): ValidationResult<DocumentUploadInput> => {
    const documentUuid = String(formData.get('documentUuid') ?? '');
    const file = getUploadedFile(formData);

    if (!documentUuid || !file) {
        return { success: false };
    }

    const payload = new FormData();
    payload.set('file', file);

    return {
        success: true,
        data: { documentUuid, payload },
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
