import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    countLessonAvailableSlots,
    describeEmptySlotDay,
    formatLessonSlotsCount,
    getLessonAvailableSlotsMessage,
    getLessonSlotsDateTo,
    getVisibleLessonAvailableSlotDays,
} from '@/lib/lesson/available-slots';
import type { LessonAvailableSlotDay } from '@/lib/lesson/schemas';
import { addDaysToIsoDate, getIsoDateRange } from '@/lib/time/iso-date';

const createDay = (
    date: string,
    slotsCount: number,
): LessonAvailableSlotDay => ({
    date,
    weekday: 1,
    schoolClosed: false,
    closureNote: '',
    dailyLimitReached: false,
    slots: Array.from({ length: slotsCount }, (_, index) => ({
        startsAt: `${date}T0${index}:00:00+02:00`,
        endsAt: `${date}T0${index + 1}:30:00+02:00`,
        startTime: `0${index}:00`,
        endTime: `0${index + 1}:30`,
    })),
});

describe('lesson available slots helpers', () => {
    it('picks the paucal form past twenty, not only for 2-4', () => {
        assert.equal(formatLessonSlotsCount(1), '1 wolny termin');
        assert.equal(formatLessonSlotsCount(3), '3 wolne terminy');
        assert.equal(formatLessonSlotsCount(22), '22 wolne terminy');
        assert.equal(formatLessonSlotsCount(13), '13 wolnych terminów');
        assert.equal(formatLessonSlotsCount(25), '25 wolnych terminów');
    });

    it('builds inclusive ISO date ranges without timezone drift', () => {
        assert.equal(addDaysToIsoDate('2026-06-23', 6), '2026-06-29');
        assert.equal(getLessonSlotsDateTo('2026-06-23'), '2026-06-29');
        assert.deepEqual(getIsoDateRange('2026-06-29', '2026-07-02'), [
            '2026-06-29',
            '2026-06-30',
            '2026-07-01',
            '2026-07-02',
        ]);
    });

    it('keeps the selected day visible and adds only days with slots', () => {
        const days = [
            createDay('2026-06-23', 0),
            createDay('2026-06-24', 2),
            createDay('2026-06-25', 0),
            createDay('2026-06-26', 1),
        ];

        assert.equal(countLessonAvailableSlots(days), 3);
        assert.deepEqual(
            getVisibleLessonAvailableSlotDays(days, '2026-06-23').map(
                (day) => day.date,
            ),
            ['2026-06-23', '2026-06-24', '2026-06-26'],
        );
    });

    it('explains when the selected day is busy but nearby days have slots', () => {
        const message = getLessonAvailableSlotsMessage(
            [createDay('2026-06-23', 0), createDay('2026-06-24', 1)],
            90,
            '2026-06-23',
        );

        assert.equal(
            message,
            'W wybranym dniu nie ma wolnych godzin. Najbliższy wolny termin: Środa, 24.06.2026.',
        );
    });
});

describe('describeEmptySlotDay', () => {
    const day = (overrides = {}) => ({
        schoolClosed: false,
        closureNote: '',
        dailyLimitReached: false,
        ...overrides,
    });

    it('names a school closure, with its note when there is one', () => {
        assert.equal(
            describeEmptySlotDay(
                day({ schoolClosed: true, closureNote: 'Dzień szkoły' }),
            ),
            'Szkoła jest zamknięta: Dzień szkoły.',
        );
        assert.equal(
            describeEmptySlotDay(day({ schoolClosed: true })),
            'Szkoła jest zamknięta w tym dniu.',
        );
    });

    it('names the learner daily cap', () => {
        assert.equal(
            describeEmptySlotDay(day({ dailyLimitReached: true })),
            'Kursant ma już tego dnia dzienny limit jazd z § 11.',
        );
    });

    it('says nothing is free otherwise', () => {
        assert.equal(
            describeEmptySlotDay(day()),
            'Brak wolnych godzin w tym dniu.',
        );
    });
});
