import { api } from '@/server';
import type { ServiceResult } from '@/types/serviceResult';

const CREATE_ANNOUNCEMENT_PATH = '/api/v1/announcement/create';

export const createAnnouncementService = async (
    title: string,
    content: string,
    pinned: boolean,
    deadline: Date,
): Promise<ServiceResult> => {
    try {
        const response = await api.post(CREATE_ANNOUNCEMENT_PATH, {
            title,
            content,
            pinned,
            deadline,
        });

        return { success: response.ok, status: response.status };
    } catch (error) {
        console.error('[createAnnouncementService] API error:', error);
        return {
            success: false,
            status: 0, // no server response
        };
    }
};
