import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getScheduleCalendarWeek } from '@/components/schedule-calendar/date';

import { firstSearchParam } from '@/utils/first-search-param';

describe('getScheduleCalendarWeek', () => {
    it('spans Monday to Sunday of the chosen day', () => {
        const week = getScheduleCalendarWeek('2026-10-01');

        assert.equal(week.selectedDate, '2026-10-01');
        assert.equal(week.weekDays.length, 7);
        assert.deepEqual(week.range, {
            dateFrom: '2026-09-28',
            dateTo: '2026-10-04',
        });
    });

    it('falls back to the current week for a date that does not exist', () => {
        const fallback = getScheduleCalendarWeek('2026-02-31');
        const today = getScheduleCalendarWeek();

        assert.deepEqual(fallback.range, today.range);
    });
});

describe('firstSearchParam', () => {
    it('reads the first value of a repeated parameter', () => {
        assert.equal(
            firstSearchParam(['2026-10-01', '2026-10-08']),
            '2026-10-01',
        );
        assert.equal(firstSearchParam('2026-10-01'), '2026-10-01');
        assert.equal(firstSearchParam(undefined), undefined);
    });
});
