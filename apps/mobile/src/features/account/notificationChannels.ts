import type { NotificationPreferences } from './api';

export type NotificationChannel = {
    key: keyof NotificationPreferences;
    label: string;
    description: string;
};

/** Push and SMS have no delivery path at all, and a switch promising one is worse than none. */
export const NOTIFICATION_CHANNELS: NotificationChannel[] = [
    {
        key: 'email',
        label: 'E-mail',
        // The web's sentence: only lesson reminders and the course review request
        // ever go by e-mail, and the tab that keeps them is "Powiadomienia" here too.
        description:
            'Przypomnienia o lekcjach i prośba o ocenę kursu przychodzą też na pocztę. Po wyłączeniu zostają tylko w Powiadomieniach.',
    },
];
