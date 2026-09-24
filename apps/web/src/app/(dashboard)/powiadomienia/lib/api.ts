import 'server-only';

import { api, queryRequired } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';
import { readMutation } from '@/server/read-mutation';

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

    // No refusal statuses: the record comes back or the call throws.
    const { read } = await readMutation(response, {
        key: 'read',
        parse: (raw) => markNotificationReadResponseSchema.parse(raw),
        fallbackMessage: '',
        failureCode: 'NOTIFICATION_MARK_READ_FAILED',
        refusalStatuses: [],
    });
    return read as MarkNotificationReadResponse;
};

export const markAllNotificationsAsReadService =
    async (): Promise<MarkAllNotificationsReadResponse> => {
        const response = await api.post(
            authApiPaths.notificationsReadAll.format(),
        );

        const { read } = await readMutation(response, {
            key: 'read',
            parse: (raw) => markAllNotificationsReadResponseSchema.parse(raw),
            fallbackMessage: '',
            failureCode: 'NOTIFICATIONS_MARK_ALL_READ_FAILED',
            refusalStatuses: [],
        });
        return read as MarkAllNotificationsReadResponse;
    };
