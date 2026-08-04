import type { NotificationPreferences } from './api';

export type NotificationChannel = {
    key: keyof NotificationPreferences;
    label: string;
    description: string;
};

/**
 * The channels the product actually drains (L26-KOM-04), following the call web
 * made in L26-KOM-02.
 *
 * E-mail has a delivery path. Push and SMS do not: the backend has no device
 * token, the delivery queue has no PUSH processor, and `expo-notifications` is
 * not a dependency of this app. A switch that promises a channel nobody
 * delivers on is worse than no switch, and the push row described itself as
 * "the fastest channel", which is a promise rather than a label.
 *
 * It lives here rather than inside the screen because it is domain data, and
 * because a list a test can read is the only way the mobile and web screens
 * stay in step.
 */
export const NOTIFICATION_CHANNELS: NotificationChannel[] = [
    {
        key: 'email',
        label: 'E-mail',
        description: 'Podsumowania i potwierdzenia na skrzynkę.',
    },
];
