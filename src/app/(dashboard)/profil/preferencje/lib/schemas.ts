import { z } from 'zod';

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
