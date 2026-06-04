import 'server-only';

import { parseApiErrorResponse } from '@/lib/api-errors';
import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import {
    announcementSchema,
    announcementsSchema,
    type Announcement,
    type UpdateAnnouncementInput,
} from './schemas';
import type { AnnouncementMutationResult } from './types';

export const getSchoolAnnouncements = async (
    schoolUuid: string,
): Promise<Announcement[]> => {
    const response = await api.get(
        schoolsApiPaths.membershipAnnouncements.format({ schoolUuid }),
    );
    if (response.status === 404 || response.status === 403) return [];
    if (!response.ok) {
        throw new Error('SCHOOL_ANNOUNCEMENTS_FETCH_FAILED');
    }

    const raw = await response.json();
    return announcementsSchema.parse(raw);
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
    schoolUuid: string,
    payload: {
        title: string;
        content: string;
        pinned: boolean;
        publishedAt?: string;
    },
): Promise<AnnouncementMutationResult> => {
    const response = await api.post(
        schoolsApiPaths.membershipAnnouncements.format({ schoolUuid }),
        payload,
    );

    return parseAnnouncementMutationResponse(
        response,
        'Nie udało się dodać ogłoszenia.',
    );
};

export const updateAnnouncementService = async (
    schoolUuid: string,
    announcementUuid: string,
    payload: UpdateAnnouncementInput,
): Promise<AnnouncementMutationResult> => {
    const response = await api.patch(
        schoolsApiPaths.membershipAnnouncement.format({
            schoolUuid,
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
    schoolUuid: string,
    announcementUuid: string,
): Promise<AnnouncementMutationResult> => {
    const response = await api.del(
        schoolsApiPaths.membershipAnnouncement.format({
            schoolUuid,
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
