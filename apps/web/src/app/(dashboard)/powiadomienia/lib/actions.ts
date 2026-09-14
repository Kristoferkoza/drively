'use server';

import { runMutationAction } from '@/lib/actions';
import { dashboardRoutes } from '@/lib/routes';
import type { FormState } from '@/types/form-state';

import {
    markAllNotificationsAsReadService,
    markNotificationAsReadService,
} from './api';

const NOTIFICATION_PATHS = [
    dashboardRoutes.notifications.format(),
    dashboardRoutes.home.format(),
];

interface NotificationActionState extends FormState {
    unreadCount?: number;
}

export async function markNotificationAsReadAction(
    notificationUuid: string,
): Promise<NotificationActionState> {
    if (!notificationUuid) {
        return {
            success: false,
            message: 'Brakuje identyfikatora powiadomienia.',
        };
    }

    return runMutationAction({
        mutate: () => markNotificationAsReadService(notificationUuid),
        revalidate: () => NOTIFICATION_PATHS,
        success: (result) => ({
            success: true,
            unreadCount: result.unreadCount,
        }),
        errorMessage:
            'Nie udało się oznaczyć powiadomienia jako przeczytanego.',
        logLabel: 'markNotificationAsReadAction',
    });
}

export async function markAllNotificationsAsReadAction(): Promise<NotificationActionState> {
    return runMutationAction({
        mutate: markAllNotificationsAsReadService,
        revalidate: () => NOTIFICATION_PATHS,
        success: (result) => ({
            success: true,
            message:
                'Wszystkie powiadomienia zostały oznaczone jako przeczytane.',
            unreadCount: result.unreadCount,
        }),
        errorMessage:
            'Nie udało się oznaczyć wszystkich powiadomień jako przeczytanych.',
        logLabel: 'markAllNotificationsAsReadAction',
    });
}
