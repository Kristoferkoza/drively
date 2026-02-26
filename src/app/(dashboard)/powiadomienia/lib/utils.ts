import { type Notification } from './schemas';

export const getUnreadNotificationsCount = (
    notifications: Notification[],
): number =>
    (notifications ?? []).reduce((acc, n) => acc + (n.read ? 0 : 1), 0);
