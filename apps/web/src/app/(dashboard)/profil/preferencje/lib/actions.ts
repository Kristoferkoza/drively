'use server';

import { runMutationAction } from '@/lib/actions';
import { api, queryRequired } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';
import { readMutation, type MutationResult } from '@/server/read-mutation';

import {
    notificationPreferencesSchema,
    type NotificationPreferences,
    type NotificationPreferencesSaveState,
} from './schemas';

const SAVE_FAILED_MESSAGE =
    'Nie udało się zapisać preferencji. Spróbuj ponownie za chwilę.';

/** Never fall back to defaults: one toggle would then PATCH the whole set and overwrite real consent. */
export async function getNotificationPreferencesAction(): Promise<NotificationPreferences> {
    return queryRequired(
        authApiPaths.preferences.format(),
        notificationPreferencesSchema,
    );
}

// A toggle, not a form: the object goes in, and the saved set rides back on the state.
export async function updateNotificationPreferencesAction(
    preferences: NotificationPreferences,
): Promise<NotificationPreferencesSaveState> {
    const parsed = notificationPreferencesSchema.safeParse(preferences);
    if (!parsed.success)
        return { success: false, message: SAVE_FAILED_MESSAGE };

    return runMutationAction<
        MutationResult<'preferences', NotificationPreferences>,
        NotificationPreferencesSaveState
    >({
        mutate: async () =>
            readMutation(
                await api.patch(authApiPaths.preferences.format(), parsed.data),
                {
                    key: 'preferences',
                    parse: (raw) => notificationPreferencesSchema.parse(raw),
                    fallbackMessage: SAVE_FAILED_MESSAGE,
                    failureCode: 'NOTIFICATION_PREFERENCES_SAVE_FAILED',
                },
            ),
        isSuccess: (result) => Boolean(result.preferences),
        success: (result) => ({
            success: true,
            message: 'Preferencje zostały zapisane',
            preferences: result.preferences ?? undefined,
        }),
        failure: (result) => ({
            success: false,
            message: result.errorMessage ?? SAVE_FAILED_MESSAGE,
        }),
        errorMessage: SAVE_FAILED_MESSAGE,
        logLabel: 'updateNotificationPreferencesAction',
    });
}
