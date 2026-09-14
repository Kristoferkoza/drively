import { formatIsoDate } from '@/lib/formatters/date';

import type {
    Notification,
    NotificationSection,
    NotificationSectionId,
} from '../schemas';

const DAY_MS = 24 * 60 * 60 * 1000;

// Calendar days, not elapsed time: deriving yesterday by subtracting 24 hours
// lands an hour off on the two days a year the clock moves, and a whole day of
// notifications fell through to the seven-day section.
const warsawDayNumber = (date: Date): number =>
    Math.round(Date.parse(`${formatIsoDate(date)}T00:00:00Z`) / DAY_MS);

const emptyNotificationSections = (): Record<
    NotificationSectionId,
    NotificationSection
> => ({
    today: { id: 'today', items: [] },
    yesterday: { id: 'yesterday', items: [] },
    last_7_days: { id: 'last_7_days', items: [] },
    last_30_days: { id: 'last_30_days', items: [] },
    older: { id: 'older', items: [] },
});

export const groupNotificationsByDate = (
    notifications: Notification[],
    now = new Date(),
): NotificationSection[] => {
    const sorted = [...notifications].sort(
        (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );

    const todayNumber = warsawDayNumber(now);
    const sections = emptyNotificationSections();

    for (const notification of sorted) {
        const { createdAt } = notification;

        if (createdAt.getTime() > now.getTime()) {
            continue;
        }

        const daysAgo = todayNumber - warsawDayNumber(createdAt);

        if (daysAgo === 0) {
            sections.today.items.push(notification);
        } else if (daysAgo === 1) {
            sections.yesterday.items.push(notification);
        } else if (daysAgo <= 7) {
            sections.last_7_days.items.push(notification);
        } else if (daysAgo <= 30) {
            sections.last_30_days.items.push(notification);
        } else {
            sections.older.items.push(notification);
        }
    }

    return [
        sections.today,
        sections.yesterday,
        sections.last_7_days,
        sections.last_30_days,
        sections.older,
    ].filter((section) => section.items.length > 0);
};
