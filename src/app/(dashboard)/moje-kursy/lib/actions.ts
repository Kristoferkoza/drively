'use server';

import { revalidatePath } from 'next/cache';

import type { FormState } from '@/types/formState';

import { createMyCourseStateExam } from './api';

const INVALID_DATA_MESSAGE = 'Nieprawidłowe dane egzaminu.';
const UNEXPECTED_ERROR_MESSAGE = 'Nie udało się zapisać egzaminu.';

const normalizeOptionalDateTime = (value: FormDataEntryValue | null): string | null => {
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
        scheduledAt: normalizeOptionalDateTime(formData.get('scheduledAt')) ?? undefined,
        resultNote: String(formData.get('resultNote') ?? ''),
    });

    if (!result) {
        return { success: false, message: UNEXPECTED_ERROR_MESSAGE };
    }

    revalidatePath('/moje-kursy');
    revalidatePath(`/moje-kursy/${courseUuid}`);

    return { success: true, message: 'Termin egzaminu WORD został zapisany.' };
};
