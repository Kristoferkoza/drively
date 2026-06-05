'use server';

import { runMutationAction } from '@/lib/actions';
import type { FormState } from '@/types/formState';

import {
    markAllNotificationsAsReadService,
    markNotificationAsReadService,
} from './api';

const NOTIFICATION_PATHS = ['/powiadomienia', '/strona-glowna'];

export interface NotificationActionState extends FormState {
    unreadCount?: number;
}

export const markNotificationAsReadAction = async (
    notificationUuid: string,
): Promise<NotificationActionState> => {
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
};

export const markAllNotificationsAsReadAction =
    async (): Promise<NotificationActionState> => {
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
    };
