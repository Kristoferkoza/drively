import { exampleNotificationPreferences } from './mock';
import type { NotificationPreferences } from './schemas';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const getNotificationPreferencesMock =
    async (): Promise<NotificationPreferences> => {
        await sleep(250);
        return exampleNotificationPreferences;
    };

export const updateNotificationPreferencesMock = async (
    _prefs: NotificationPreferences,
): Promise<{ ok: true }> => {
    await sleep(350);
    return { ok: true };
};
