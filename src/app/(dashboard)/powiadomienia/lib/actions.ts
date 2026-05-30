'use server';

import { revalidatePath } from 'next/cache';

import type { FormState } from '@/types/formState';

import {
    markAllNotificationsAsReadService,
    markNotificationAsReadService,
} from './api';

const revalidateNotificationPaths = () => {
    revalidatePath('/powiadomienia');
    revalidatePath('/strona-glowna');
};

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

    try {
        const result = await markNotificationAsReadService(notificationUuid);
        revalidateNotificationPaths();

        return {
            success: true,
            unreadCount: result.unreadCount,
        };
    } catch (error) {
        console.error('[markNotificationAsReadAction] API error:', error);
        return {
            success: false,
            message: 'Nie udało się oznaczyć powiadomienia jako przeczytanego.',
        };
    }
};

export const markAllNotificationsAsReadAction =
    async (): Promise<NotificationActionState> => {
        try {
            const result = await markAllNotificationsAsReadService();
            revalidateNotificationPaths();

            return {
                success: true,
                message:
                    'Wszystkie powiadomienia zostały oznaczone jako przeczytane.',
                unreadCount: result.unreadCount,
            };
        } catch (error) {
            console.error(
                '[markAllNotificationsAsReadAction] API error:',
                error,
            );
            return {
                success: false,
                message:
                    'Nie udało się oznaczyć wszystkich powiadomień jako przeczytanych.',
            };
        }
    };
