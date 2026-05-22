import 'server-only';

import { api } from '@/server';

import {
    announcementSchema,
    announcementsSchema,
    type Announcement,
    type UpdateAnnouncementInput,
} from './schemas';

interface AnnouncementServiceResult {
    success: boolean;
    status: number;
    announcement?: Announcement;
}

const getAnnouncementsPath = (schoolUuid: string) =>
    `/api/v1/schools/memberships/${schoolUuid}/announcements/`;

const getAnnouncementPath = (schoolUuid: string, announcementUuid: string) =>
    `${getAnnouncementsPath(schoolUuid)}${announcementUuid}/`;

export const getSchoolAnnouncements = async (
    schoolUuid: string,
): Promise<Announcement[]> => {
    const response = await api.get(getAnnouncementsPath(schoolUuid));
    if (response.status === 404 || response.status === 403) return [];
    if (!response.ok) {
        throw new Error('SCHOOL_ANNOUNCEMENTS_FETCH_FAILED');
    }

    const raw = await response.json();
    return announcementsSchema.parse(raw);
};

export const createAnnouncementService = async (
    schoolUuid: string,
    payload: {
        title: string;
        content: string;
        pinned: boolean;
        publishedAt?: string;
    },
): Promise<AnnouncementServiceResult> => {
    const response = await api.post(getAnnouncementsPath(schoolUuid), payload);
    const announcement = response.ok
        ? announcementSchema.parse(await response.json())
        : undefined;

    return { success: response.ok, status: response.status, announcement };
};

export const updateAnnouncementService = async (
    schoolUuid: string,
    announcementUuid: string,
    payload: UpdateAnnouncementInput,
): Promise<AnnouncementServiceResult> => {
    const response = await api.patch(
        getAnnouncementPath(schoolUuid, announcementUuid),
        payload,
    );
    const announcement = response.ok
        ? announcementSchema.parse(await response.json())
        : undefined;

    return { success: response.ok, status: response.status, announcement };
};

export const deleteAnnouncementService = async (
    schoolUuid: string,
    announcementUuid: string,
): Promise<AnnouncementServiceResult> => {
    const response = await api.del(getAnnouncementPath(schoolUuid, announcementUuid));
    return { success: response.ok, status: response.status };
};
