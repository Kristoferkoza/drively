import type {
    Notification,
    NotificationSection,
    NotificationSectionId,
} from '../schemas';

/**
 * Computes start of day for a fixed timezone offset, independent of runtime timezone.
 * The default offset matches Polish winter time and is enough for UI grouping.
 */
const startOfDayWithOffset = (date: Date, offsetMinutes: number) => {
    const offsetMs = offsetMinutes * 60_000;
    const shifted = new Date(date.getTime() + offsetMs);

    const year = shifted.getUTCFullYear();
    const month = shifted.getUTCMonth();
    const day = shifted.getUTCDate();

    return new Date(Date.UTC(year, month, day) - offsetMs);
};

const addDays = (date: Date, days: number) => {
    const nextDate = new Date(date);
    nextDate.setDate(nextDate.getDate() + days);
    return nextDate;
};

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
    tzOffsetMinutes = 60,
): NotificationSection[] => {
    const sorted = [...notifications].sort(
        (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );

    const todayStart = startOfDayWithOffset(now, tzOffsetMinutes);
    const yesterdayStart = addDays(todayStart, -1);
    const last7Start = addDays(todayStart, -7);
    const last30Start = addDays(todayStart, -30);
    const sections = emptyNotificationSections();

    for (const notification of sorted) {
        const createdAt = notification.createdAt;
        const dayStart = startOfDayWithOffset(createdAt, tzOffsetMinutes);

        if (createdAt.getTime() > now.getTime()) {
            continue;
        }

        if (dayStart.getTime() === todayStart.getTime()) {
            sections.today.items.push(notification);
            continue;
        }

        if (dayStart.getTime() === yesterdayStart.getTime()) {
            sections.yesterday.items.push(notification);
            continue;
        }

        if (createdAt.getTime() >= last7Start.getTime()) {
            sections.last_7_days.items.push(notification);
            continue;
        }

        if (createdAt.getTime() >= last30Start.getTime()) {
            sections.last_30_days.items.push(notification);
            continue;
        }

        sections.older.items.push(notification);
    }

    return [
        sections.today,
        sections.yesterday,
        sections.last_7_days,
        sections.last_30_days,
        sections.older,
    ].filter((section) => section.items.length > 0);
};
