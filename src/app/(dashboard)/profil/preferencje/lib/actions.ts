'use server';

import { api } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';

import {
    notificationPreferencesSchema,
    type NotificationPreferences,
} from './schemas';

class PreferencesUpdateError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'PreferencesUpdateError';
        Object.setPrototypeOf(this, PreferencesUpdateError.prototype);
    }
}

export const getNotificationPreferencesAction =
    async (): Promise<NotificationPreferences | null> => {
        try {
            const response = await api.get(authApiPaths.preferences.format());
            if (!response.ok) return null;

            const raw = await response.json();
            return notificationPreferencesSchema.parse(raw);
        } catch (error) {
            console.error(
                '[getNotificationPreferencesAction] API error:',
                error,
            );
            return null;
        }
    };

export const updateNotificationPreferencesAction = async (
    preferences: NotificationPreferences,
): Promise<NotificationPreferences> => {
    const parsed = notificationPreferencesSchema.parse(preferences);

    const response = await api.patch(authApiPaths.preferences.format(), parsed);

    if (!response.ok) {
        throw new PreferencesUpdateError('Nie udało się zapisać preferencji');
    }

    const raw = await response.json();
    return notificationPreferencesSchema.parse(raw);
};
