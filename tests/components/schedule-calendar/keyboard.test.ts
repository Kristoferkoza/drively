import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getScheduleCalendarCreateShortcutTargetIndex,
    getScheduleCalendarKeyboardTargetIndex,
    scheduleCalendarCreateShortcutAriaKey,
    type ScheduleCalendarKeyboardItemDescriptor,
} from '@/components/schedule-calendar/keyboard';

const items: ScheduleCalendarKeyboardItemDescriptor[] = [
    { date: '2026-07-06', startMinutes: 8 * 60 },
    { date: '2026-07-06', startMinutes: 10 * 60 },
    { date: '2026-07-07', startMinutes: 7 * 60 + 30 },
    { date: '2026-07-07', startMinutes: 9 * 60 },
    { date: '2026-07-08', startMinutes: 11 * 60 },
];

const shortcutSlots: ScheduleCalendarKeyboardItemDescriptor[] = [
    { date: '2026-07-06', startMinutes: 7 * 60 },
    { date: '2026-07-06', startMinutes: 11 * 60 },
    { date: '2026-07-07', startMinutes: 8 * 60 },
];

describe('schedule calendar keyboard navigation', () => {
    it('documents the create shortcut with a browser-safe modifier', () => {
        assert.equal(scheduleCalendarCreateShortcutAriaKey, 'Alt+N');
    });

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

    it('does not wrap horizontal navigation across calendar edges', () => {
        assert.equal(
            getScheduleCalendarKeyboardTargetIndex(items, 0, 'left'),
            undefined,
        );
        assert.equal(
            getScheduleCalendarKeyboardTargetIndex(items, 4, 'right'),
            undefined,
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

    it('uses the next free slot in the same day for the create shortcut', () => {
        assert.equal(
            getScheduleCalendarCreateShortcutTargetIndex(shortcutSlots, {
                date: '2026-07-06',
                startMinutes: 8 * 60,
            }),
            1,
        );
    });

    it('falls forward to the next day for the create shortcut', () => {
        assert.equal(
            getScheduleCalendarCreateShortcutTargetIndex(shortcutSlots, {
                date: '2026-07-06',
                startMinutes: 21 * 60,
            }),
            2,
        );
    });

    it('uses the first available slot when the create shortcut has no reference', () => {
        assert.equal(
            getScheduleCalendarCreateShortcutTargetIndex(shortcutSlots),
            0,
        );
    });
});
