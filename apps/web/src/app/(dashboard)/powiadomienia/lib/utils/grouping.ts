import type {
    Notification,
    NotificationSection,
    NotificationSectionId,
} from '../schemas';

const WARSAW_TIME_ZONE = 'Europe/Warsaw';
const DAY_MS = 24 * 60 * 60 * 1000;

const warsawPartsFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone: WARSAW_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
});

/**
 * Europe/Warsaw time zone offset (in minutes) for a given instant, taking
 * daylight saving time (DST) into account: +60 in winter, +120 in summer. This
 * keeps the "today/yesterday" grouping correct all year round, not only in
 * winter (the offset used to be hard-coded to 60).
 */
export const getWarsawOffsetMinutes = (date: Date): number => {
    const parts = warsawPartsFormatter.formatToParts(date);
    const value = (type: Intl.DateTimeFormatPartTypes) =>
        Number(parts.find((part) => part.type === type)?.value);

    // 'hour' is sometimes reported as 24 at midnight in some environments.
    const hour = value('hour') % 24;
    const wallClockAsUtc = Date.UTC(
        value('year'),
        value('month') - 1,
        value('day'),
        hour,
        value('minute'),
        value('second'),
    );

    return Math.round((wallClockAsUtc - date.getTime()) / 60_000);
};

/**
 * Start of day (midnight) in the Warsaw time zone for a given instant,
 * expressed as a UTC instant. Independent of the runtime time zone.
 */
const startOfDayWithOffset = (date: Date, offsetMinutes: number) => {
    const offsetMs = offsetMinutes * 60_000;
    const shifted = new Date(date.getTime() + offsetMs);

    const year = shifted.getUTCFullYear();
    const month = shifted.getUTCMonth();
    const day = shifted.getUTCDate();

    return new Date(Date.UTC(year, month, day) - offsetMs);
};

const addDays = (date: Date, days: number) =>
    new Date(date.getTime() + days * DAY_MS);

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
    resolveOffsetMinutes: (date: Date) => number = getWarsawOffsetMinutes,
): NotificationSection[] => {
    const sorted = [...notifications].sort(
        (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );

    const todayStart = startOfDayWithOffset(now, resolveOffsetMinutes(now));
    const yesterdayStart = addDays(todayStart, -1);
    const last7Start = addDays(todayStart, -7);
    const last30Start = addDays(todayStart, -30);
    const sections = emptyNotificationSections();

    for (const notification of sorted) {
        const createdAt = notification.createdAt;
        const dayStart = startOfDayWithOffset(
            createdAt,
            resolveOffsetMinutes(createdAt),
        );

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
