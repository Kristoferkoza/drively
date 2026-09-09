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
        description: 'Podsumowania i potwierdzenia na skrzynkę.',
    },
];
