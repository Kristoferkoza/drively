import { z } from 'zod';

import type { FormState } from '@/types/form-state';

export const notificationPreferencesSchema = z.object({
    email: z.boolean(),
    push: z.boolean(),
    sms: z.boolean(),

    lessonReminders: z.boolean(),
    examReminders: z.boolean(),
    progressUpdates: z.boolean(),
    marketing: z.boolean(),

    showLearningSection: z.boolean(),
});

export type NotificationPreferences = z.infer<
    typeof notificationPreferencesSchema
>;

export interface NotificationPreferencesSaveState extends FormState {
    preferences?: NotificationPreferences;
}
