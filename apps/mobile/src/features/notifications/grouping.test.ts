import { type Notification } from './api';
import { groupNotificationsByDate } from './grouping';

// Minimal notification with a given id + timestamp; other fields are filler.
function notif(uuid: string, createdAt: string): Notification {
    return {
        uuid,
        type: 'system',
        title: uuid,
        message: '',
        status: 'info',
        priority: 'low',
        read: false,
        createdAt,
    };
}

// Fixed reference point: 2026-07-15 12:00 local.
const NOW = new Date(2026, 6, 15, 12, 0, 0);
const at = (y: number, m: number, d: number, h = 9) =>
    new Date(y, m, d, h).toISOString();

describe('groupNotificationsByDate', () => {
    it('buckets notifications into date sections and drops empty ones', () => {
        const sections = groupNotificationsByDate(
            [
                notif('today', at(2026, 6, 15)),
                notif('yesterday', at(2026, 6, 14)),
                notif('fiveDays', at(2026, 6, 10)),
                notif('twentyDays', at(2026, 5, 25)),
                notif('old', at(2026, 5, 5)),
            ],
            NOW,
        );

        expect(sections.map((s) => s.title)).toEqual([
            'Dziś',
            'Wczoraj',
            'Ostatnie 7 dni',
            'Ostatnie 30 dni',
            'Starsze',
        ]);
        expect(sections[0]?.data[0]?.uuid).toBe('today');
        expect(sections[4]?.data[0]?.uuid).toBe('old');
    });

    it('omits sections with no notifications', () => {
        const sections = groupNotificationsByDate(
            [notif('a', at(2026, 6, 15)), notif('b', at(2026, 6, 15, 8))],
            NOW,
        );

        expect(sections).toHaveLength(1);
        expect(sections[0]?.title).toBe('Dziś');
        // Newest first within a section.
        expect(sections[0]?.data.map((n) => n.uuid)).toEqual(['a', 'b']);
    });
});
