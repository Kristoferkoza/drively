'use server';

import { revalidatePath } from 'next/cache';

import type { FormState } from '@/types/formState';

import {
    createMyCourseReview,
    createMyCourseStateExam,
    uploadMyCourseDocumentFile,
} from './api';

const INVALID_DATA_MESSAGE = 'Nieprawidłowe dane egzaminu.';
const UNEXPECTED_ERROR_MESSAGE = 'Nie udało się zapisać egzaminu.';

const normalizeOptionalDateTime = (
    value: FormDataEntryValue | null,
): string | null => {
    const text = String(value ?? '').trim();
    if (!text) return null;
    return text;
};

export const createMyCourseStateExamAction = async (
    courseUuid: string,
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const examType = String(formData.get('examType') ?? '');
    if (examType !== 'THEORY' && examType !== 'PRACTICAL') {
        return { success: false, message: INVALID_DATA_MESSAGE };
    }

    const result = await createMyCourseStateExam(courseUuid, {
        examKind: 'STATE',
        examType,
        status: 'SCHEDULED',
        scheduledAt:
            normalizeOptionalDateTime(formData.get('scheduledAt')) ?? undefined,
        resultNote: String(formData.get('resultNote') ?? ''),
    });

    if (!result) {
        return { success: false, message: UNEXPECTED_ERROR_MESSAGE };
    }

    revalidatePath('/moje-kursy');
    revalidatePath(`/moje-kursy/${courseUuid}`);

    return { success: true, message: 'Termin egzaminu WORD został zapisany.' };
};

const DOCUMENT_UPLOAD_ERROR_MESSAGE = 'Nie udało się przesłać dokumentu.';

const getUploadedFile = (formData: FormData): File | null => {
    const file = formData.get('file');
    if (!(file instanceof File) || file.size === 0) return null;
    return file;
};

export const uploadMyCourseDocumentAction = async (
    courseUuid: string,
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

    const result = await uploadMyCourseDocumentFile(
        courseUuid,
        documentUuid,
        payload,
    );
    if (!result) {
        return { success: false, message: DOCUMENT_UPLOAD_ERROR_MESSAGE };
    }

    revalidatePath('/moje-kursy');
    revalidatePath(`/moje-kursy/${courseUuid}`);

    return {
        success: true,
        message: 'Dokument został przesłany do weryfikacji.',
    };
};

const REVIEW_CREATE_ERROR_MESSAGE = 'Nie udało się dodać opinii.';

export const createMyCourseReviewAction = async (
    courseUuid: string,
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const rating = Number(formData.get('rating'));
    const comment = String(formData.get('comment') ?? '').trim();

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        return { success: false, message: 'Wybierz ocenę od 1 do 5.' };
    }

    const result = await createMyCourseReview(courseUuid, { rating, comment });
    if (!result.review) {
        return {
            success: false,
            message: result.errorMessage ?? REVIEW_CREATE_ERROR_MESSAGE,
        };
    }

    revalidatePath('/moje-kursy');
    revalidatePath(`/moje-kursy/${courseUuid}`);

    return {
        success: true,
        message: 'Opinia została dodana i czeka na moderację szkoły.',
    };
};
