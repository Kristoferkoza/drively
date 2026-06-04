import 'server-only';

import { api, type QueryParams } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';

import {
    markAllNotificationsReadResponseSchema,
    markNotificationReadResponseSchema,
    notificationsResponseSchema,
    type MarkAllNotificationsReadResponse,
    type MarkNotificationReadResponse,
    type NotificationsResponse,
} from './schemas';

interface NotificationsParams {
    status?: string;
    limit: number;
    offset: number;
}

const buildNotificationsParams = ({
    status,
    limit,
    offset,
}: NotificationsParams): QueryParams => ({
    status,
    limit,
    offset,
});

export const getMyNotifications = async (
    params: NotificationsParams,
): Promise<NotificationsResponse> => {
    const response = await api.get(
        authApiPaths.notifications.format(),
        buildNotificationsParams(params),
    );

    if (!response.ok) {
        throw new Error('NOTIFICATIONS_FETCH_FAILED');
    }

    const raw = await response.json();
    return notificationsResponseSchema.parse(raw);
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
