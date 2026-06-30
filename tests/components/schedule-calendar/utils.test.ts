import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    SCHEDULE_CALENDAR_SHOW_ALL_TOKEN,
    resolveScheduleCalendarDefaultedHiddenTypes,
    serializeScheduleCalendarHiddenTypes,
} from '@/components/schedule-calendar/utils';

const DEFAULTS = [
    'student_bookable_slot',
    'school_extra_availability',
] as const;

describe('resolveScheduleCalendarDefaultedHiddenTypes', () => {
    it('uses defaults when the URL param is absent (empty)', () => {
        assert.deepEqual(
            resolveScheduleCalendarDefaultedHiddenTypes([], DEFAULTS),
            ['student_bookable_slot', 'school_extra_availability'],
        );
    });

    it('treats the show-all token as nothing hidden', () => {
        assert.deepEqual(
            resolveScheduleCalendarDefaultedHiddenTypes(
                [SCHEDULE_CALENDAR_SHOW_ALL_TOKEN],
                DEFAULTS,
            ),
            [],
        );
    });

    it('uses an explicit non-empty set verbatim', () => {
        assert.deepEqual(
            resolveScheduleCalendarDefaultedHiddenTypes(
                ['student_lesson'],
                DEFAULTS,
            ),
            ['student_lesson'],
        );
    });
});

describe('serializeScheduleCalendarHiddenTypes', () => {
    it('persists show-all as the sentinel when defaults exist', () => {
        assert.deepEqual(serializeScheduleCalendarHiddenTypes([], DEFAULTS), [
            SCHEDULE_CALENDAR_SHOW_ALL_TOKEN,
        ]);
    });

    it('clears the param (null) when nothing hidden and no defaults', () => {
        assert.equal(serializeScheduleCalendarHiddenTypes([], []), null);
    });

    it('returns the explicit set when something is hidden', () => {
        assert.deepEqual(
            serializeScheduleCalendarHiddenTypes(['student_lesson'], DEFAULTS),
            ['student_lesson'],
        );
    });
});
