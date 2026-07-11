import { type Notification } from './api';

export type NotificationSection = {
    title: string;
    data: Notification[];
};

const DAY_MS = 24 * 60 * 60 * 1000;

// Local midnight for a Date (device time zone). Mobile runs in the user's own
// zone, so device-local day boundaries group "today/yesterday" correctly without
// the server's timezone gymnastics (Hermes' Intl is too limited for that here).
function startOfLocalDay(date: Date): number {
    return new Date(
        date.getFullYear(),
        date.getMonth(),
        date.getDate(),
    ).getTime();
}

// Group notifications (newest first) into date buckets for a SectionList.
// Returns only non-empty sections, in recency order.
export function groupNotificationsByDate(
    notifications: Notification[],
    now: Date = new Date(),
): NotificationSection[] {
    const todayStart = startOfLocalDay(now);

    const buckets: { title: string; minStart: number; data: Notification[] }[] =
        [
            { title: 'Dziś', minStart: todayStart, data: [] },
            { title: 'Wczoraj', minStart: todayStart - DAY_MS, data: [] },
            {
                title: 'Ostatnie 7 dni',
                minStart: todayStart - 7 * DAY_MS,
                data: [],
            },
            {
                title: 'Ostatnie 30 dni',
                minStart: todayStart - 30 * DAY_MS,
                data: [],
            },
            { title: 'Starsze', minStart: -Infinity, data: [] },
        ];

    const sorted = [...notifications].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt),
    );

    for (const notification of sorted) {
        const created = new Date(notification.createdAt).getTime();
        const dayStart = Number.isNaN(created)
            ? -Infinity
            : startOfLocalDay(new Date(created));
        const bucket = buckets.find((b) => dayStart >= b.minStart);
        // buckets always end with minStart -Infinity, so a match is guaranteed.
        bucket?.data.push(notification);
    }

    return buckets
        .filter((bucket) => bucket.data.length > 0)
        .map(({ title, data }) => ({ title, data }));
}
