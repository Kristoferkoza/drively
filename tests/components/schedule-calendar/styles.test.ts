import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getScheduleCalendarEventAccentClassName,
    getScheduleCalendarEventClassName,
} from '@/components/schedule-calendar/styles';
import type { ScheduleCalendarEvent } from '@/components/schedule-calendar/types';

const makeEvent = (
    overrides: Partial<ScheduleCalendarEvent>,
): ScheduleCalendarEvent => ({
    uuid: 'event-1',
    type: 'instructor_availability',
    date: '2026-07-06',
    startsAt: new Date('2026-07-06T08:00:00.000Z'),
    startTime: '08:00',
    endTime: '16:00',
    title: 'Grafik instruktora',
    tone: 'secondary',
    visualRole: 'event',
    ...overrides,
});

describe('schedule calendar styles', () => {
    it('uses quiet background colors for background overlays', () => {
        const className = getScheduleCalendarEventClassName(
            makeEvent({ visualRole: 'background-overlay' }),
        );

        assert.match(className, /bg-secondary\/10/);
        assert.doesNotMatch(className, /bg-purple-700/);
    });

    it('maps foreground tones to leading accent strips', () => {
        const className = getScheduleCalendarEventAccentClassName(
            makeEvent({ tone: 'primary' }),
        );

        assert.match(className, /before:bg-blue-600/);
    });
});
