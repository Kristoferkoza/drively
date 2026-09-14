'use server';

import { createMutationAction, runMutationAction } from '@/lib/actions';
import { UNEXPECTED_SERVER_ERROR } from '@/lib/errors';
import type { FormState } from '@/types/form-state';

import {
    ANNOUNCEMENT_CREATED_MESSAGE,
    ANNOUNCEMENT_DELETED_MESSAGE,
    CHANGES_SAVED_DESCRIPTION,
    INVALID_ANNOUNCEMENT_MESSAGE,
} from './announcement-actions/constants';
import {
    getAnnouncementUpdateInput,
    parseCreateAnnouncementInput,
    toPublishedAt,
} from './announcement-actions/payload';
import {
    announcementMutationSucceeded,
    getAnnouncementMutationErrorMessage,
} from './announcement-actions/results';
import { getAnnouncementPaths } from './announcement-actions/revalidation';
import type {
    AnnouncementActionResult,
    CreateAnnouncementInput,
} from './announcement-actions/types';
import {
    createAnnouncementService,
    deleteAnnouncementService,
    updateAnnouncementService,
} from './api';
import type { Announcement, UpdateAnnouncementInput } from './schemas';
import type { AnnouncementMutationResult } from './types';

const createAnnouncementMutation = createMutationAction<
    CreateAnnouncementInput,
    AnnouncementMutationResult,
    AnnouncementActionResult
>({
    parse: parseCreateAnnouncementInput,
    mutate: ({ schoolSlug, title, content, pinned, deadline }) =>
        createAnnouncementService(schoolSlug, {
            title,
            content,
            pinned,
            publishedAt: toPublishedAt(deadline),
        }),
    isSuccess: announcementMutationSucceeded,
    revalidate: ({ input }) => getAnnouncementPaths(input.schoolSlug),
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

export async function createAnnouncement(
    previousState: AnnouncementActionResult,
    formData: FormData,
): Promise<AnnouncementActionResult> {
    return createAnnouncementMutation(previousState, formData);
}

export async function updateAnnouncement(
    schoolSlug: string,
    announcementUuid: string,
    input: UpdateAnnouncementInput,
): Promise<AnnouncementActionResult> {
    const validation = getAnnouncementUpdateInput(
        schoolSlug,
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
                validation.data.schoolSlug,
                validation.data.announcementUuid,
                validation.data.payload,
            ),
        isSuccess: (result) => result.success && Boolean(result.announcement),
        revalidate: () => getAnnouncementPaths(validation.data.schoolSlug),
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
}

export async function deleteAnnouncement(
    schoolSlug: string,
    announcementUuid: string,
): Promise<FormState> {
    return runMutationAction({
        mutate: () => deleteAnnouncementService(schoolSlug, announcementUuid),
        isSuccess: announcementMutationSucceeded,
        revalidate: () => getAnnouncementPaths(schoolSlug),
        failure: (result) => ({
            success: false,
            message: getAnnouncementMutationErrorMessage(result),
        }),
        success: () => ({
            success: true,
            message: ANNOUNCEMENT_DELETED_MESSAGE,
        }),
        errorMessage: UNEXPECTED_SERVER_ERROR,
        logLabel: 'deleteAnnouncement',
    });
}
