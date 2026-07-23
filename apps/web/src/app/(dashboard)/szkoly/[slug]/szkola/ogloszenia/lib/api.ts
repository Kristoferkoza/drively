import 'server-only';

import { parseApiErrorResponse } from '@/lib/api-errors';
import { api, query } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import {
    announcementSchema,
    announcementsSchema,
    type Announcement,
    type UpdateAnnouncementInput,
} from './schemas';
import type { AnnouncementMutationResult } from './types';

export const getSchoolAnnouncements = async (
    schoolSlug: string,
): Promise<Announcement[]> => {
    return query(
        schoolsApiPaths.membershipAnnouncements.format({ schoolSlug }),
        announcementsSchema,
        {
            fallback: [],
            fallbackStatuses: [401, 403, 404],
        },
    );
};

const parseAnnouncementMutationResponse = async (
    response: Response,
    fallback: string,
): Promise<AnnouncementMutationResult> => {
    if (!response.ok) {
        return {
            success: false,
            status: response.status,
            error: await parseApiErrorResponse(response, fallback),
        };
    }

    return {
        success: true,
        status: response.status,
        announcement: announcementSchema.parse(await response.json()),
    };
};

export const createAnnouncementService = async (
    schoolSlug: string,
    payload: {
        title: string;
        content: string;
        pinned: boolean;
        publishedAt?: string;
    },
): Promise<AnnouncementMutationResult> => {
    const response = await api.post(
        schoolsApiPaths.membershipAnnouncements.format({ schoolSlug }),
        payload,
    );

    return parseAnnouncementMutationResponse(
        response,
        'Nie udało się dodać ogłoszenia.',
    );
};

export const updateAnnouncementService = async (
    schoolSlug: string,
    announcementUuid: string,
    payload: UpdateAnnouncementInput,
): Promise<AnnouncementMutationResult> => {
    const response = await api.patch(
        schoolsApiPaths.membershipAnnouncement.format({
            schoolSlug,
            announcementUuid,
        }),
        payload,
    );

    return parseAnnouncementMutationResponse(
        response,
        'Nie udało się zaktualizować ogłoszenia.',
    );
};

export const deleteAnnouncementService = async (
    schoolSlug: string,
    announcementUuid: string,
): Promise<AnnouncementMutationResult> => {
    const response = await api.del(
        schoolsApiPaths.membershipAnnouncement.format({
            schoolSlug,
            announcementUuid,
        }),
    );

    if (!response.ok) {
        return {
            success: false,
            status: response.status,
            error: await parseApiErrorResponse(
                response,
                'Nie udało się usunąć ogłoszenia.',
            ),
        };
    }

    return { success: true, status: response.status };
};
