'use server';

import { revalidatePath } from 'next/cache';

import type { FormState } from '@/types/formState';

import {
    createMyCourseReview,
    createMyCourseStateExam,
    uploadMyCourseDocumentFile,
} from './api';
import {
    createMyCourseReviewSchema,
    createMyCourseStateExamSchema,
} from './schemas';

const INVALID_DATA_MESSAGE = 'Nieprawidłowe dane egzaminu.';
const UNEXPECTED_ERROR_MESSAGE = 'Nie udało się zapisać egzaminu.';

const COURSE_PATHS = (courseUuid: string) => [
    '/moje-kursy',
    `/moje-kursy/${courseUuid}`,
];

const revalidateCoursePaths = (courseUuid: string) => {
    COURSE_PATHS(courseUuid).forEach((path) => revalidatePath(path));
};

export const createMyCourseStateExamAction = async (
    courseUuid: string,
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const parsed = createMyCourseStateExamSchema.safeParse({
        examType: String(formData.get('examType') ?? ''),
        scheduledAt: String(formData.get('scheduledAt') ?? ''),
        resultNote: String(formData.get('resultNote') ?? ''),
    });

    if (!parsed.success) {
        return { success: false, message: INVALID_DATA_MESSAGE };
    }

    const result = await createMyCourseStateExam(courseUuid, {
        examKind: 'STATE',
        examType: parsed.data.examType,
        status: 'SCHEDULED',
        scheduledAt: parsed.data.scheduledAt,
        resultNote: parsed.data.resultNote,
    });

    if (!result) {
        return { success: false, message: UNEXPECTED_ERROR_MESSAGE };
    }

    revalidateCoursePaths(courseUuid);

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

    revalidateCoursePaths(courseUuid);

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
    const parsed = createMyCourseReviewSchema.safeParse({
        rating: String(formData.get('rating') ?? ''),
        comment: String(formData.get('comment') ?? ''),
    });

    if (!parsed.success) {
        return { success: false, message: 'Wybierz ocenę od 1 do 5.' };
    }

    const result = await createMyCourseReview(courseUuid, parsed.data);
    if (!result.review) {
        return {
            success: false,
            message: result.errorMessage ?? REVIEW_CREATE_ERROR_MESSAGE,
        };
    }

    revalidateCoursePaths(courseUuid);

    return {
        success: true,
        message: 'Opinia została dodana i czeka na moderację szkoły.',
    };
};
