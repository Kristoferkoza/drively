import 'server-only';

import { api, queryRequired } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';

import {
    markAllNotificationsReadResponseSchema,
    markNotificationReadResponseSchema,
    notificationsResponseSchema,
    type MarkAllNotificationsReadResponse,
    type MarkNotificationReadResponse,
    type NotificationsResponse,
} from './schemas';

type NotificationsParams = {
    status?: string;
    limit: number;
    offset: number;
};

export const getMyNotifications = async (
    params: NotificationsParams,
): Promise<NotificationsResponse> => {
    return queryRequired(
        authApiPaths.notifications.format(),
        notificationsResponseSchema,
        { params },
    );
};

export const markNotificationAsReadService = async (
    notificationUuid: string,
): Promise<MarkNotificationReadResponse> => {
    const response = await api.post(
        authApiPaths.notificationRead.format({ notificationUuid }),
    );

    if (!response.ok) {
        throw new Error('NOTIFICATION_MARK_READ_FAILED');
    }

    const raw = await response.json();
    return markNotificationReadResponseSchema.parse(raw);
};

export const markAllNotificationsAsReadService =
    async (): Promise<MarkAllNotificationsReadResponse> => {
        const response = await api.post(
            authApiPaths.notificationsReadAll.format(),
        );

        if (!response.ok) {
            throw new Error('NOTIFICATIONS_MARK_ALL_READ_FAILED');
        }

        const raw = await response.json();
        return markAllNotificationsReadResponseSchema.parse(raw);
    };
