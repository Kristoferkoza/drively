import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    filterScheduleCalendarEventsByHiddenLegendTypes,
    getScheduleCalendarEventSummary,
    getScheduleCalendarHiddenLegendTypes,
    getScheduleCalendarLegendVisibilityState,
} from '@/components/schedule-calendar/utils';
import type {
    ScheduleCalendarEvent,
    ScheduleCalendarLegendItem,
} from '@/components/schedule-calendar/types';

const legend: ScheduleCalendarLegendItem[] = [
    { type: 'lesson', label: 'Lekcje' },
    { type: 'bookable_slot', label: 'Sloty do rezerwacji' },
    {
        type: 'unavailable',
        label: 'Niedostępność',
        eventTypes: ['instructor_unavailable'],
    },
];

const makeEvent = (
    type: string,
    overrides: Partial<ScheduleCalendarEvent> = {},
): ScheduleCalendarEvent => ({
    uuid: `${type}-1`,
    type,
    date: '2026-07-06',
    startsAt: new Date('2026-07-06T08:00:00.000Z'),
    startTime: '08:00',
    endTime: '09:00',
    title: type,
    tone: 'primary',
    ...overrides,
});

describe('schedule calendar legend filters', () => {
    it('normalizes hidden legend types from repeated and comma-separated params', () => {
        const hiddenTypes = getScheduleCalendarHiddenLegendTypes(
            ['lesson,bookable_slot', 'unknown'],
            legend,
        );

        assert.deepEqual(hiddenTypes, ['lesson', 'bookable_slot']);
    });

    it('returns reusable visibility counts for legend feedback', () => {
        const visibilityState = getScheduleCalendarLegendVisibilityState(
            legend,
            ['bookable_slot', 'unknown'],
        );

        assert.deepEqual(visibilityState, {
            totalCount: 3,
            visibleCount: 2,
            hiddenCount: 1,
            hasHiddenTypes: true,
            areAllTypesHidden: false,
        });
    });

    it('detects when every legend item is hidden', () => {
        const visibilityState = getScheduleCalendarLegendVisibilityState(
            legend,
            ['lesson', 'bookable_slot', 'unavailable'],
        );

        assert.equal(visibilityState.visibleCount, 0);
        assert.equal(visibilityState.hiddenCount, 3);
        assert.equal(visibilityState.areAllTypesHidden, true);
    });

    it('keeps all events visible when no legend filter is active', () => {
        const events = [makeEvent('lesson'), makeEvent('bookable_slot')];

        assert.deepEqual(
            filterScheduleCalendarEventsByHiddenLegendTypes(
                events,
                legend,
                undefined,
            ),
            events,
        );
    });

    it('keeps event kind labels in serializable summaries', () => {
        const summary = getScheduleCalendarEventSummary(
            makeEvent('lesson', { kindLabel: 'Lekcja' }),
        );

        assert.equal(summary.kindLabel, 'Lekcja');
    });

    it('hides event types controlled by unselected legend items', () => {
        const events = [
            makeEvent('lesson'),
            makeEvent('bookable_slot'),
            makeEvent('instructor_unavailable'),
        ];

        const filteredEvents = filterScheduleCalendarEventsByHiddenLegendTypes(
            events,
            legend,
            ['bookable_slot', 'unavailable'],
        );

        assert.deepEqual(
            filteredEvents.map((event) => event.type),
            ['lesson'],
        );
    });
});
