import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getScheduleCalendarKeyboardTargetIndex,
    type ScheduleCalendarKeyboardItemDescriptor,
} from '@/components/schedule-calendar/keyboard';

const items: ScheduleCalendarKeyboardItemDescriptor[] = [
    { date: '2026-07-06', startMinutes: 8 * 60 },
    { date: '2026-07-06', startMinutes: 10 * 60 },
    { date: '2026-07-07', startMinutes: 7 * 60 + 30 },
    { date: '2026-07-07', startMinutes: 9 * 60 },
    { date: '2026-07-08', startMinutes: 11 * 60 },
];

describe('schedule calendar keyboard navigation', () => {
    it('moves vertically within the same day by time', () => {
        assert.equal(
            getScheduleCalendarKeyboardTargetIndex(items, 0, 'down'),
            1,
        );
        assert.equal(
            getScheduleCalendarKeyboardTargetIndex(items, 1, 'up'),
            0,
        );
    });

    it('moves horizontally to the nearest time in adjacent days', () => {
        assert.equal(
            getScheduleCalendarKeyboardTargetIndex(items, 1, 'right'),
            3,
        );
        assert.equal(
            getScheduleCalendarKeyboardTargetIndex(items, 3, 'left'),
            0,
        );
    });

    it('jumps to the first and last focusable item in the current day', () => {
        assert.equal(
            getScheduleCalendarKeyboardTargetIndex(items, 1, 'first'),
            0,
        );
        assert.equal(
            getScheduleCalendarKeyboardTargetIndex(items, 0, 'last'),
            1,
        );
    });

    it('starts keyboard navigation when no current item is resolved', () => {
        assert.equal(
            getScheduleCalendarKeyboardTargetIndex(items, -1, 'down'),
            0,
        );
        assert.equal(
            getScheduleCalendarKeyboardTargetIndex(items, -1, 'last'),
            4,
        );
    });
});
