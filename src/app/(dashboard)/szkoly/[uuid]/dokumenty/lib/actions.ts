'use server';

import { revalidatePath } from 'next/cache';

import type { FormState } from '@/types/formState';

import { schoolCourseDocumentUpdateSchema } from './schemas';
import {
    updateSchoolCourseDocumentService,
    uploadSchoolCourseDocumentFileService,
} from './api';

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

export const updateSchoolCourseDocument = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const validatedFields = getDocumentUpdateInput(formData);
    if (!validatedFields.success) {
        return { success: false, message: INVALID_DATA_MESSAGE };
    }

    const result = await updateSchoolCourseDocumentService(validatedFields.data);
    if (!result) {
        return { success: false, message: UNEXPECTED_ERROR_MESSAGE };
    }

    revalidatePath(`/szkoly/${validatedFields.data.schoolUuid}`);
    revalidatePath(`/szkoly/${validatedFields.data.schoolUuid}/dokumenty`);
    revalidatePath(`/szkoly/${validatedFields.data.schoolUuid}/kursanci`);
    revalidatePath(
        `/szkoly/${validatedFields.data.schoolUuid}/kursanci/${result.enrollmentUuid}`,
    );

    return { success: true, message: 'Status dokumentu został zaktualizowany.' };
};


const getUploadedFile = (formData: FormData): File | null => {
    const file = formData.get('file');
    if (!(file instanceof File) || file.size === 0) return null;
    return file;
};

export const uploadSchoolCourseDocument = async (
    schoolUuid: string,
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const documentUuid = String(formData.get('documentUuid') ?? '');
    const file = getUploadedFile(formData);

    if (!documentUuid || !file) {
        return { success: false, message: 'Wybierz plik dokumentu.' };
    }

    const payload = new FormData();
    payload.set('file', file);

    const result = await uploadSchoolCourseDocumentFileService(
        schoolUuid,
        documentUuid,
        payload,
    );
    if (!result) {
        return { success: false, message: 'Nie udało się przesłać dokumentu.' };
    }

    revalidatePath(`/szkoly/${schoolUuid}`);
    revalidatePath(`/szkoly/${schoolUuid}/dokumenty`);
    revalidatePath(`/szkoly/${schoolUuid}/kursanci`);
    revalidatePath(`/szkoly/${schoolUuid}/kursanci/${result.enrollmentUuid}`);

    return { success: true, message: 'Dokument został przesłany do weryfikacji.' };
};
