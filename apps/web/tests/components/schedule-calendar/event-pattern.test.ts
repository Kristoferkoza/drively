import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getScheduleCalendarEventPatternClassName } from '@/components/schedule-calendar/styles';

import { getLessonCalendarEventPattern } from '@/lib/lesson/calendar-pattern';

describe('lesson calendar event pattern', () => {
    it('draws a proposal dashed and an absence hatched', () => {
        assert.equal(
            getLessonCalendarEventPattern({
                type: 'lesson',
                status: 'proposed',
            }),
            'dashed',
        );
        assert.equal(
            getLessonCalendarEventPattern({
                type: 'lesson',
                status: 'no_show',
            }),
            'hatched',
        );
    });

    it('leaves plain lesson statuses untextured', () => {
        for (const status of ['scheduled', 'completed', 'cancelled', 'expired'])
            assert.equal(
                getLessonCalendarEventPattern({ type: 'lesson', status }),
                undefined,
            );
    });

    it('never textures non-lesson events that share a tone', () => {
        // `destructive` also means "school closed" and `warning` also means a
        // pending slot; hatching those would repaint the school-closures
        // calendar, where an unavailability is the ordinary content.
        assert.equal(
            getLessonCalendarEventPattern({
                type: 'school_unavailable',
                status: 'unavailable',
            }),
            undefined,
        );
        assert.equal(
            getLessonCalendarEventPattern({
                type: 'bookable_slot',
                status: 'active',
            }),
            undefined,
        );
    });

    it('resolves pattern classes and stays empty without a pattern', () => {
        assert.match(
            getScheduleCalendarEventPatternClassName('dashed'),
            /border-dashed/,
        );
        assert.match(
            getScheduleCalendarEventPatternClassName('hatched'),
            /repeating-linear-gradient/,
        );
        assert.equal(getScheduleCalendarEventPatternClassName(undefined), '');
    });
});
