'use server';

import { api, queryRequired } from '@/server';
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

/**
 * Required page data: a failed fetch reaches the route error boundary instead of
 * dissolving into null. The caller must not fall back to default preferences on
 * failure, because a user who then toggles one switch would PATCH the whole
 * default set and silently overwrite their real consent (marketing, SMS).
 */
export async function getNotificationPreferencesAction(): Promise<NotificationPreferences> {
    return queryRequired(
        authApiPaths.preferences.format(),
        notificationPreferencesSchema,
    );
}

export async function updateNotificationPreferencesAction(
    preferences: NotificationPreferences,
): Promise<NotificationPreferences> {
    const parsed = notificationPreferencesSchema.parse(preferences);

    const response = await api.patch(authApiPaths.preferences.format(), parsed);

    if (!response.ok) {
        throw new PreferencesUpdateError('Nie udało się zapisać preferencji');
    }

    const raw = await response.json();
    return notificationPreferencesSchema.parse(raw);
}
