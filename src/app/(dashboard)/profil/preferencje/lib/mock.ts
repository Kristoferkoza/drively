import type { NotificationPreferences } from './schemas';

export const exampleNotificationPreferences: NotificationPreferences = {
    email: true,
    push: true,
    sms: false,

    lessonReminders: true,
    examReminders: true,
    progressUpdates: true,
    marketing: false,

    showLearningSection: true,
};
