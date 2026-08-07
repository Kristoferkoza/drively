import type {
    Notification,
    NotificationSection,
    NotificationSectionId,
} from '../schemas';

const WARSAW_TIME_ZONE = 'Europe/Warsaw';
const DAY_MS = 24 * 60 * 60 * 1000;

const warsawDayFormatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: WARSAW_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
});

/**
 * Which Warsaw calendar day an instant falls on, counted in days.
 *
 * The sections ask a question about calendar days, not about elapsed time, and
 * that distinction is the whole reason this helper exists. Deriving yesterday
 * by subtracting 24 hours from today's midnight lands an hour off on the two
 * days a year the clock moves, so the equality test for "yesterday" stopped
 * matching and a whole day of notifications fell through to the seven-day
 * section. Asking the formatter which day it is cannot drift.
 */
const warsawDayNumber = (date: Date): number =>
    Math.round(
        Date.parse(`${warsawDayFormatter.format(date)}T00:00:00Z`) / DAY_MS,
    );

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
