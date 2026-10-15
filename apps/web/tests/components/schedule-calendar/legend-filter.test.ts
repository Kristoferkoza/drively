import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type {
    ScheduleCalendarEvent,
    ScheduleCalendarLegendItem,
} from '@/components/schedule-calendar/types';
import {
    filterScheduleCalendarEventsByHiddenLegendTypes,
    getScheduleCalendarDayA11yLabel,
    getScheduleCalendarEventSummary,
    getScheduleCalendarFilterA11ySummary,
    getScheduleCalendarFilterLegend,
    getScheduleCalendarHiddenLegendTypes,
    getScheduleCalendarLegendVisibilityState,
} from '@/components/schedule-calendar/utils';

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
    it('offers no filter for a single type, which could only hide the whole calendar', () => {
        const single = [{ type: 'closure', label: 'Zamknięcia' }];
        const pattern = {
            type: 'proposed',
            label: 'Propozycja',
            pattern: 'dashed' as const,
        };

        assert.deepEqual(getScheduleCalendarFilterLegend(single), []);
        assert.deepEqual(
            getScheduleCalendarFilterLegend([...single, pattern]),
            [],
        );
        assert.deepEqual(
            getScheduleCalendarFilterLegend([...legend, pattern]),
            legend,
        );
        assert.deepEqual(getScheduleCalendarFilterLegend(undefined), []);
    });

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

    it('builds day labels that mention hidden events for screen readers', () => {
        assert.equal(
            getScheduleCalendarDayA11yLabel({
                dayLabel: 'poniedziałek, 6 lip',
                visibleEventCount: 2,
                totalEventCount: 5,
            }),
            'poniedziałek, 6 lip, 2 widoczne wpisy, 3 wpisy ukryte filtrami legendy',
        );
    });

    it('describes active legend filters for screen readers', () => {
        assert.equal(
            getScheduleCalendarFilterA11ySummary({
                visibleEventCount: 1,
                totalEventCount: 4,
                hiddenLegendTypeCount: 2,
                totalLegendTypeCount: 3,
            }),
            'Filtry legendy są aktywne. Widoczne typy: 1 z 3. 1 widoczny wpis z 4. 3 wpisy ukryte filtrami legendy.',
        );
    });

    it('does not add a filter summary when legend filters are inactive', () => {
        assert.equal(
            getScheduleCalendarFilterA11ySummary({
                visibleEventCount: 4,
                totalEventCount: 4,
                hiddenLegendTypeCount: 0,
                totalLegendTypeCount: 3,
            }),
            undefined,
        );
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
