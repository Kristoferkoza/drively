'use server';

import { revalidatePath } from 'next/cache';

import { createFieldGetter } from '@/lib/form';
import type { FormState } from '@/types/formState';

import {
    createAnnouncementSchema,
    updateAnnouncementSchema,
    type Announcement,
    type UpdateAnnouncementInput,
} from './schemas';
import {
    createAnnouncementService,
    deleteAnnouncementService,
    updateAnnouncementService,
} from './service';

const INVALID_ANNOUNCEMENT_MESSAGE = 'Nieprawidłowe dane ogłoszenia.';
const UNEXPECTED_SERVER_ERROR = 'Wystąpił nieoczekiwany błąd serwera.';
const ANNOUNCEMENT_CREATED_MESSAGE = 'Dodano ogłoszenie.';
const CHANGES_SAVED_DESCRIPTION = 'Zmiany zostały zapisane.';

export interface AnnouncementActionResult extends FormState {
    announcement?: Announcement;
}

const toBoolean = (v: unknown): boolean => {
    if (v === true) return true;
    if (v === false) return false;
    if (typeof v === 'string') {
        const s = v.trim().toLowerCase();
        return s === 'true' || s === '1' || s === 'on' || s === 'yes';
    }
    return false;
};

const toPublishedAt = (value?: string): string | undefined => {
    const trimmed = value?.trim();
    if (!trimmed) return undefined;

    return new Date(`${trimmed}T00:00:00.000Z`).toISOString();
};

const revalidateAnnouncementPaths = (schoolUuid: string) => {
    revalidatePath(`/szkoly/${schoolUuid}`);
    revalidatePath(`/szkoly/${schoolUuid}/ogloszenia`);
};

export const createAnnouncement = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const field = createFieldGetter(formData);

    const validatedFields = createAnnouncementSchema.safeParse({
        schoolUuid: field('schoolUuid'),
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

    try {
        const { schoolUuid, title, content, pinned, deadline } =
            validatedFields.data;

        const result = await createAnnouncementService(schoolUuid, {
            title,
            content,
            pinned,
            publishedAt: toPublishedAt(deadline),
        });

        if (!result.success) {
            return {
                success: false,
                message: UNEXPECTED_SERVER_ERROR,
            };
        }

        revalidateAnnouncementPaths(schoolUuid);

        return {
            success: true,
            message: ANNOUNCEMENT_CREATED_MESSAGE,
            description: CHANGES_SAVED_DESCRIPTION,
        };
    } catch (error) {
        console.error('[createAnnouncement] Network error:', error);
        return { success: false };
    }
};

export const updateAnnouncement = async (
    schoolUuid: string,
    announcementUuid: string,
    input: UpdateAnnouncementInput,
): Promise<AnnouncementActionResult> => {
    const validatedFields = updateAnnouncementSchema.safeParse(input);
    if (!validatedFields.success) {
        return {
            success: false,
            message: INVALID_ANNOUNCEMENT_MESSAGE,
        };
    }

    try {
        const result = await updateAnnouncementService(
            schoolUuid,
            announcementUuid,
            validatedFields.data,
        );

        if (!result.success || !result.announcement) {
            return {
                success: false,
                message: UNEXPECTED_SERVER_ERROR,
            };
        }

        revalidateAnnouncementPaths(schoolUuid);

        return {
            success: true,
            message: CHANGES_SAVED_DESCRIPTION,
            announcement: result.announcement,
        };
    } catch (error) {
        console.error('[updateAnnouncement] Network error:', error);
        return { success: false };
    }
};

export const deleteAnnouncement = async (
    schoolUuid: string,
    announcementUuid: string,
): Promise<FormState> => {
    try {
        const result = await deleteAnnouncementService(schoolUuid, announcementUuid);

        if (!result.success) {
            return {
                success: false,
                message: UNEXPECTED_SERVER_ERROR,
            };
        }

        revalidateAnnouncementPaths(schoolUuid);

        return {
            success: true,
            message: 'Ogłoszenie zostało usunięte.',
        };
    } catch (error) {
        console.error('[deleteAnnouncement] Network error:', error);
        return { success: false };
    }
};
