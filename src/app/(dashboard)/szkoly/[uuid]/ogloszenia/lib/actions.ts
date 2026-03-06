'use server';

import { createFieldGetter } from '@/lib/form';
import type { FormState } from '@/types/formState';
import type { ServiceResult } from '@/types/serviceResult';

import { createAnnouncementSchema } from './schemas';
import { createAnnouncementService } from './service';

const INVALID_ANNOUNCEMENT_MESSAGE = 'Nieprawidłowe dane ogłoszenia.';
const UNEXPECTED_SERVER_ERROR = 'Wystąpił nieoczekiwany błąd serwera.';
const ANNOUNCEMENT_CREATED_MESSAGE = 'Dodano ogłoszenie.';
const CHANGES_SAVED_DESCRIPTION = 'Zmiany zostały zapisane.';

const toBoolean = (v: unknown): boolean => {
    // checkbox w FormData zwykle: "on" albo brak wartości
    if (v === true) return true;
    if (v === false) return false;
    if (typeof v === 'string') {
        const s = v.trim().toLowerCase();
        return s === 'true' || s === '1' || s === 'on' || s === 'yes';
    }
    return false;
};

export const createAnnouncement = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const field = createFieldGetter(formData);

    const validatedFields = createAnnouncementSchema.safeParse({
        title: field('title'),
        content: field('content'),
        pinned: toBoolean(field('pinned')),
        deadline: field('deadline'),
    });

    if (!validatedFields.success) {
        return {
            success: false,
            message: INVALID_ANNOUNCEMENT_MESSAGE,
        };
    }

    let result: ServiceResult;
    try {
        const { title, content, pinned, deadline } = validatedFields.data;

        result = await createAnnouncementService(
            title,
            content,
            pinned,
            new Date(deadline),
        );
    } catch (error) {
        console.error('[createAnnouncement] Network error:', error);
        return { success: false };
    }

    if (!result.success) {
        return {
            success: false,
            message: UNEXPECTED_SERVER_ERROR,
        };
    }

    return {
        success: true,
        message: ANNOUNCEMENT_CREATED_MESSAGE,
        description: CHANGES_SAVED_DESCRIPTION,
    };
};
