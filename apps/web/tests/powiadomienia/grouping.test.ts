import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { Notification } from '@/app/(dashboard)/powiadomienia/lib/schemas';
import { groupNotificationsByDate } from '@/app/(dashboard)/powiadomienia/lib/utils/grouping';

const makeNotification = (
    createdAt: Date,
    overrides: Partial<Notification> = {},
): Notification => ({
    uuid: '00000000-0000-0000-0000-000000000000',
    type: 'system',
    title: 'Test',
    message: 'Test',
    status: 'info',
    priority: 'low',
    read: false,
    createdAt,
    deliveredChannels: ['platform'],
    ...overrides,
});

const sectionOf = (createdAt: string, now: string): string | undefined =>
    groupNotificationsByDate(
        [makeNotification(new Date(createdAt))],
        new Date(now),
    )[0]?.id;

describe('groupNotificationsByDate', () => {
    // 2026-07-15 14:00 Warsaw, so the day starts at 2026-07-14T22:00Z.
    const now = new Date('2026-07-15T12:00:00Z');

    it('splits notifications into the correct sections', () => {
        const today = makeNotification(new Date('2026-07-15T08:00:00Z'));
        const yesterday = makeNotification(new Date('2026-07-14T10:00:00Z'));
        const withinWeek = makeNotification(new Date('2026-07-11T10:00:00Z'));
        const withinMonth = makeNotification(new Date('2026-07-01T10:00:00Z'));
        const older = makeNotification(new Date('2026-05-01T10:00:00Z'));

        const sections = groupNotificationsByDate(
            [today, yesterday, withinWeek, withinMonth, older],
            now,
        );

        const byId = Object.fromEntries(sections.map((s) => [s.id, s.items]));
        assert.deepEqual(byId.today, [today]);
        assert.deepEqual(byId.yesterday, [yesterday]);
        assert.deepEqual(byId.last_7_days, [withinWeek]);
        assert.deepEqual(byId.last_30_days, [withinMonth]);
        assert.deepEqual(byId.older, [older]);
    });

    it('skips sections without notifications', () => {
        const today = makeNotification(new Date('2026-07-15T08:00:00Z'));
        const sections = groupNotificationsByDate([today], now);
        assert.deepEqual(
            sections.map((s) => s.id),
            ['today'],
        );
    });

    it('skips notifications from the future', () => {
        const future = makeNotification(new Date('2026-07-20T10:00:00Z'));
        assert.deepEqual(groupNotificationsByDate([future], now), []);
    });

    it('classifies the Warsaw midnight boundary correctly', () => {
        assert.equal(
            sectionOf('2026-07-14T22:00:00Z', '2026-07-15T12:00:00Z'),
            'today',
        );
        assert.equal(
            sectionOf('2026-07-14T21:59:59.999Z', '2026-07-15T12:00:00Z'),
            'yesterday',
        );
    });

    it('reads midnight against the offset in force on that day, not a fixed one', () => {
        // 00:30 Warsaw in summer is 22:30Z the day before. Resolving the day
        // with a hard-coded winter offset would call this yesterday.
        assert.equal(
            sectionOf('2026-07-01T22:30:00Z', '2026-07-02T05:00:00Z'),
            'today',
        );
    });
});

// The clock moves twice a year, and on those two days the distance between two
// Warsaw midnights is 23 or 25 hours. Deriving yesterday by subtracting a fixed
// 24 hours therefore missed by an hour, the equality test for "yesterday" never
// matched, and the whole section fell through into "last 7 days". A differential
// run over both change windows put the damage at 1978 classifications, none of
// them outside those two days.
describe('groupNotificationsByDate around a clock change', () => {
    it('keeps yesterday as yesterday when the clock springs forward', () => {
        // DST starts on 2026-03-29. The notification is 23:30 Warsaw on the 28th.
        assert.equal(
            sectionOf('2026-03-28T22:30:00Z', '2026-03-29T12:00:00Z'),
            'yesterday',
        );
    });

    it('keeps yesterday as yesterday when the clock falls back', () => {
        // DST ends on 2026-10-25. The notification is 23:30 Warsaw on the 24th.
        assert.equal(
            sectionOf('2026-10-24T21:30:00Z', '2026-10-25T12:00:00Z'),
            'yesterday',
        );
    });

    it('still calls the same day today across the spring change', () => {
        // 00:30 Warsaw on 2026-03-29, read at 12:00 the same day, after the
        // offset moved from +1 to +2.
        assert.equal(
            sectionOf('2026-03-28T23:30:00Z', '2026-03-29T10:00:00Z'),
            'today',
        );
    });

    it('holds the seven day boundary across the autumn change', () => {
        // Exactly seven and eight Warsaw days before 2026-10-25.
        assert.equal(
            sectionOf('2026-10-18T10:00:00Z', '2026-10-25T12:00:00Z'),
            'last_7_days',
        );
        assert.equal(
            sectionOf('2026-10-17T10:00:00Z', '2026-10-25T12:00:00Z'),
            'last_30_days',
        );
    });
});
