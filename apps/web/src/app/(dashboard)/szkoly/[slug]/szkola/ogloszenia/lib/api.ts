import 'server-only';

import { api, query } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import { readMutation } from '@/server/read-mutation';

import {
    announcementSchema,
    announcementsSchema,
    type Announcement,
    type UpdateAnnouncementInput,
} from './schemas';
import type {
    AnnouncementDeleteResult,
    AnnouncementMutationResult,
} from './types';

export const getSchoolAnnouncements = async (
    schoolSlug: string,
): Promise<Announcement[]> => {
    return query(
        schoolsApiPaths.membershipAnnouncements.format({ schoolSlug }),
        announcementsSchema,
        {
            fallback: [],
            fallbackStatuses: [403, 404],
        },
    );
};

const parseAnnouncementMutationResponse = (
    response: Response,
    fallbackMessage: string,
): Promise<AnnouncementMutationResult> =>
    readMutation(response, {
        key: 'announcement',
        parse: (raw) => announcementSchema.parse(raw),
        fallbackMessage,
        failureCode: 'ANNOUNCEMENT_SAVE_FAILED',
    });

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
): Promise<AnnouncementDeleteResult> => {
    const response = await api.del(
        schoolsApiPaths.membershipAnnouncement.format({
            schoolSlug,
            announcementUuid,
        }),
    );

    return readMutation(response, {
        key: 'deleted',
        fallbackMessage: 'Nie udało się usunąć ogłoszenia.',
        failureCode: 'ANNOUNCEMENT_DELETE_FAILED',
    });
};
