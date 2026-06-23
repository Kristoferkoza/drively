import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    formatScheduleCalendarMinutes,
    getScheduleCalendarEmptySlotRanges,
    parseScheduleTimeToMinutes,
} from '@/components/schedule-calendar/time';

describe('schedule calendar time helpers', () => {
    it('formats minutes since midnight as a time label', () => {
        assert.equal(formatScheduleCalendarMinutes(6 * 60), '06:00');
        assert.equal(formatScheduleCalendarMinutes(16 * 60 + 30), '16:30');
    });

    it('offers empty create ranges every 30 minutes with 90-minute defaults', () => {
        const ranges = getScheduleCalendarEmptySlotRanges();
        const labels = ranges.map(
            (range) => `${range.startTime}-${range.endTime}`,
        );

        assert.deepEqual(labels.slice(0, 3), [
            '06:00-07:30',
            '06:30-08:00',
            '07:00-08:30',
        ]);
        assert.ok(labels.includes('16:30-18:00'));
        assert.equal(labels.at(-1), '20:30-22:00');

        for (const range of ranges) {
            assert.equal(range.endMinutes - range.startMinutes, 90);
            assert.ok([0, 30].includes(range.startMinutes % 60));
            assert.ok([0, 30].includes(range.endMinutes % 60));
        }
    });

    it('parses generated ranges back to minute values', () => {
        const range = getScheduleCalendarEmptySlotRanges().find(
            (candidate) => candidate.startTime === '16:30',
        );

        assert.ok(range);
        assert.equal(parseScheduleTimeToMinutes(range.startTime), 16 * 60 + 30);
        assert.equal(parseScheduleTimeToMinutes(range.endTime), 18 * 60);
    });
});
