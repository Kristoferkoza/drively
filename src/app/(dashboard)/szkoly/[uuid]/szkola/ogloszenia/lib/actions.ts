'use server';

import { createMutationAction, runMutationAction } from '@/lib/actions';
import type { FormState } from '@/types/formState';

import {
    ANNOUNCEMENT_CREATED_MESSAGE,
    ANNOUNCEMENT_DELETED_MESSAGE,
    CHANGES_SAVED_DESCRIPTION,
    INVALID_ANNOUNCEMENT_MESSAGE,
    UNEXPECTED_SERVER_ERROR,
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

export type { AnnouncementActionResult } from './announcement-actions/types';

const createAnnouncementMutation = createMutationAction<
    CreateAnnouncementInput,
    AnnouncementMutationResult,
    AnnouncementActionResult
>({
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

export const createAnnouncement = async (
    previousState: AnnouncementActionResult,
    formData: FormData,
): Promise<AnnouncementActionResult> =>
    createAnnouncementMutation(previousState, formData);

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
            message: ANNOUNCEMENT_DELETED_MESSAGE,
        }),
        errorMessage: UNEXPECTED_SERVER_ERROR,
        logLabel: 'deleteAnnouncement',
    });
};
