import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { Notification } from '@/app/(dashboard)/powiadomienia/lib/schemas';
import {
    getWarsawOffsetMinutes,
    groupNotificationsByDate,
} from '@/app/(dashboard)/powiadomienia/lib/utils/grouping';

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

// Latem offset resolvera daje +120 (CEST), zima +60 (CET).
const SUMMER_OFFSET = () => 120;

describe('getWarsawOffsetMinutes', () => {
    it('returns +120 in summer (CEST daylight saving time)', () => {
        assert.equal(
            getWarsawOffsetMinutes(new Date('2026-07-01T12:00:00Z')),
            120,
        );
    });

    it('returns +60 in winter (CET standard time)', () => {
        assert.equal(
            getWarsawOffsetMinutes(new Date('2026-01-15T12:00:00Z')),
            60,
        );
    });
});

describe('groupNotificationsByDate', () => {
    // now = 2026-07-15 14:00 Warsaw (CEST) => poczatek dnia = 2026-07-14T22:00Z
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
            SUMMER_OFFSET,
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
        const sections = groupNotificationsByDate([today], now, SUMMER_OFFSET);
        assert.deepEqual(
            sections.map((s) => s.id),
            ['today'],
        );
    });

    it('skips notifications from the future', () => {
        const future = makeNotification(new Date('2026-07-20T10:00:00Z'));
        const sections = groupNotificationsByDate([future], now, SUMMER_OFFSET);
        assert.deepEqual(sections, []);
    });

    it('classifies the Warsaw midnight boundary correctly', () => {
        // poczatek dnia Warsaw = 2026-07-14T22:00:00Z
        const atMidnight = makeNotification(new Date('2026-07-14T22:00:00Z'));
        const justBefore = makeNotification(
            new Date('2026-07-14T21:59:59.999Z'),
        );

        const sections = groupNotificationsByDate(
            [atMidnight, justBefore],
            now,
            SUMMER_OFFSET,
        );
        const byId = Object.fromEntries(sections.map((s) => [s.id, s.items]));
        assert.deepEqual(byId.today, [atMidnight]);
        assert.deepEqual(byId.yesterday, [justBefore]);
    });

    it('groups a notification just after midnight in summer as today (DST regression)', () => {
        // Domyslny resolver (prawdziwe Intl Europe/Warsaw), lato = UTC+2.
        // now = 07:00 Warsaw 2 lipca; powiadomienie = 00:30 Warsaw 2 lipca.
        const summerNow = new Date('2026-07-02T05:00:00Z');
        const justAfterMidnight = makeNotification(
            new Date('2026-07-01T22:30:00Z'),
        );

        const sections = groupNotificationsByDate(
            [justAfterMidnight],
            summerNow,
        );
        // Ze starym, zakodowanym na sztywno offsetem 60 trafiloby do "wczoraj".
        assert.deepEqual(
            sections.map((s) => s.id),
            ['today'],
        );
    });
});
