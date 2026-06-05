'use server';

import {
    createMutationAction,
    runMutationAction,
    type ValidationResult,
} from '@/lib/actions';
import { createFieldGetter } from '@/lib/form';
import { schoolRoutes } from '@/lib/routes';
import type { FormState } from '@/types/formState';

import {
    createAnnouncementService,
    deleteAnnouncementService,
    updateAnnouncementService,
} from './api';
import {
    createAnnouncementSchema,
    updateAnnouncementSchema,
    type Announcement,
    type UpdateAnnouncementInput,
} from './schemas';
import type { AnnouncementMutationResult } from './types';

const INVALID_ANNOUNCEMENT_MESSAGE = 'Nieprawidłowe dane ogłoszenia.';
const UNEXPECTED_SERVER_ERROR = 'Wystąpił nieoczekiwany błąd serwera.';
const ANNOUNCEMENT_CREATED_MESSAGE = 'Dodano ogłoszenie.';
const CHANGES_SAVED_DESCRIPTION = 'Zmiany zostały zapisane.';

export interface AnnouncementActionResult extends FormState {
    announcement?: Announcement;
}

interface CreateAnnouncementInput {
    schoolUuid: string;
    title: string;
    content: string;
    pinned: boolean;
    deadline?: string;
}

interface UpdateAnnouncementActionInput {
    schoolUuid: string;
    announcementUuid: string;
    payload: UpdateAnnouncementInput;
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

const getAnnouncementPaths = (schoolUuid: string) => [
    schoolRoutes.dashboard.format({ schoolUuid }),
    schoolRoutes.announcements.format({ schoolUuid }),
];

const parseCreateAnnouncementInput = (
    formData: FormData,
): ValidationResult<CreateAnnouncementInput> => {
    const field = createFieldGetter(formData);

    const validatedFields = createAnnouncementSchema.safeParse({
        schoolUuid: field('schoolUuid'),
        title: field('title'),
        content: field('content'),
        pinned: toBoolean(field('pinned')),
        deadline: field('deadline'),
    });

    if (!validatedFields.success) {
        return { success: false };
    }

    return { success: true, data: validatedFields.data };
};

const announcementMutationSucceeded = (result: AnnouncementMutationResult) =>
    result.success;

const getAnnouncementMutationErrorMessage = (
    result: AnnouncementMutationResult,
): string => result.error?.message ?? UNEXPECTED_SERVER_ERROR;

export const createAnnouncement = createMutationAction({
    parse: parseCreateAnnouncementInput,
    mutate: ({ schoolUuid, title, content, pinned, deadline }) =>
        createAnnouncementService(schoolUuid, {
            title,
            content,
            pinned,
            publishedAt: toPublishedAt(deadline),
        }),
    isSuccess: announcementMutationSucceeded,
    revalidate: ({ input }) => getAnnouncementPaths(input.schoolUuid),
    failure: ({ result }) => ({
        success: false,
        message: getAnnouncementMutationErrorMessage(result),
    }),
    success: () => ({
        success: true,
        message: ANNOUNCEMENT_CREATED_MESSAGE,
        description: CHANGES_SAVED_DESCRIPTION,
    }),
    invalidMessage: INVALID_ANNOUNCEMENT_MESSAGE,
    errorMessage: UNEXPECTED_SERVER_ERROR,
    logLabel: 'createAnnouncement',
});

const getAnnouncementUpdateInput = (
    schoolUuid: string,
    announcementUuid: string,
    input: UpdateAnnouncementInput,
): ValidationResult<UpdateAnnouncementActionInput> => {
    const validatedFields = updateAnnouncementSchema.safeParse(input);
    if (!validatedFields.success) {
        return { success: false };
    }

    return {
        success: true,
        data: {
            schoolUuid,
            announcementUuid,
            payload: validatedFields.data,
        },
    };
};

export const updateAnnouncement = async (
    schoolUuid: string,
    announcementUuid: string,
    input: UpdateAnnouncementInput,
): Promise<AnnouncementActionResult> => {
    const validation = getAnnouncementUpdateInput(
        schoolUuid,
        announcementUuid,
        input,
    );
    if (!validation.success) {
        return {
            success: false,
            message: INVALID_ANNOUNCEMENT_MESSAGE,
        };
    }

    return runMutationAction<
        AnnouncementMutationResult,
        AnnouncementActionResult
    >({
        mutate: () =>
            updateAnnouncementService(
                validation.data.schoolUuid,
                validation.data.announcementUuid,
                validation.data.payload,
            ),
        isSuccess: (result) => result.success && Boolean(result.announcement),
        revalidate: () => getAnnouncementPaths(validation.data.schoolUuid),
        failure: (result) => ({
            success: false,
            message: getAnnouncementMutationErrorMessage(result),
        }),
        success: (result) => ({
            success: true,
            message: CHANGES_SAVED_DESCRIPTION,
            announcement: result.announcement as Announcement,
        }),
        errorMessage: UNEXPECTED_SERVER_ERROR,
        logLabel: 'updateAnnouncement',
    });
};

export const deleteAnnouncement = async (
    schoolUuid: string,
    announcementUuid: string,
): Promise<FormState> => {
    return runMutationAction({
        mutate: () => deleteAnnouncementService(schoolUuid, announcementUuid),
        isSuccess: announcementMutationSucceeded,
        revalidate: () => getAnnouncementPaths(schoolUuid),
        failure: (result) => ({
            success: false,
            message: getAnnouncementMutationErrorMessage(result),
        }),
        success: () => ({
            success: true,
            message: 'Ogłoszenie zostało usunięte.',
        }),
        errorMessage: UNEXPECTED_SERVER_ERROR,
        logLabel: 'deleteAnnouncement',
    });
};
