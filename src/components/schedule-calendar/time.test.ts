import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    formatScheduleCalendarMinutes,
    getScheduleCalendarEmptySlotRanges,
    parseScheduleTimeToMinutes,
} from './time';

describe('schedule calendar time helpers', () => {
    it('formats minutes since midnight as a time label', () => {
        assert.equal(formatScheduleCalendarMinutes(6 * 60), '06:00');
        assert.equal(formatScheduleCalendarMinutes(16 * 60 + 30), '16:30');
    });

    it('offers empty create ranges every 30 minutes with one-hour defaults', () => {
        const ranges = getScheduleCalendarEmptySlotRanges();
        const labels = ranges.map(
            (range) => `${range.startTime}-${range.endTime}`,
        );

        assert.deepEqual(labels.slice(0, 3), [
            '06:00-07:00',
            '06:30-07:30',
            '07:00-08:00',
        ]);
        assert.ok(labels.includes('16:30-17:30'));
        assert.equal(labels.at(-1), '21:00-22:00');

        for (const range of ranges) {
            assert.equal(range.endMinutes - range.startMinutes, 60);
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
        assert.equal(parseScheduleTimeToMinutes(range.endTime), 17 * 60 + 30);
    });
});
