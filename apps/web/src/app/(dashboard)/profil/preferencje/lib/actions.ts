'use server';

import { api, queryRequired } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';

import {
    notificationPreferencesSchema,
    type NotificationPreferences,
} from './schemas';

/** Never fall back to defaults: one toggle would then PATCH the whole set and overwrite real consent. */
export async function getNotificationPreferencesAction(): Promise<NotificationPreferences> {
    return queryRequired(
        authApiPaths.preferences.format(),
        notificationPreferencesSchema,
    );
}

// Outside the mutation helper: the caller needs the saved preferences back,
// and a `FormState` cannot carry them without the toggle losing its state.
export async function updateNotificationPreferencesAction(
    preferences: NotificationPreferences,
): Promise<NotificationPreferences> {
    const parsed = notificationPreferencesSchema.parse(preferences);

    const response = await api.patch(authApiPaths.preferences.format(), parsed);

    if (!response.ok) {
        throw new Error('Nie udało się zapisać preferencji');
    }

    const raw = await response.json();
    return notificationPreferencesSchema.parse(raw);
}
