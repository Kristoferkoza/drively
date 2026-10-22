import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    buildScheduleCalendarEventDetails,
    toLessonCalendarLegend,
    toScheduleCalendarEventBase,
} from '@/lib/calendar/event-adapter';
import type { ScheduleCalendarEventSource } from '@/lib/calendar/event-schema';

const sourceEvent = (
    overrides: Partial<ScheduleCalendarEventSource> = {},
): ScheduleCalendarEventSource => ({
    uuid: 'event-1',
    type: 'lesson',
    date: '2026-07-06',
    startsAt: new Date('2026-07-06T08:00:00.000Z'),
    endsAt: new Date('2026-07-06T09:30:00.000Z'),
    startTime: '08:00',
    endTime: '09:30',
    durationMinutes: 90,
    title: 'Jazda z Anną',
    subtitle: '',
    status: 'scheduled',
    statusLabel: 'Zaplanowana',
    tone: 'primary',
    note: '',
    isBlocking: true,
    source: 'lesson',
    instructorUuid: null,
    instructorName: 'Jan Instruktor',
    ...overrides,
});

describe('toScheduleCalendarEventBase', () => {
    it('carries the shared fields onto the calendar contract', () => {
        const event = toScheduleCalendarEventBase(sourceEvent());

        assert.equal(event.uuid, 'event-1');
        assert.equal(event.type, 'lesson');
        assert.equal(event.date, '2026-07-06');
        assert.equal(event.startTime, '08:00');
        assert.equal(event.endTime, '09:30');
        assert.equal(event.title, 'Jazda z Anną');
        assert.equal(event.tone, 'primary');
        assert.equal(event.status, 'scheduled');
        assert.equal(event.statusLabel, 'Zaplanowana');
        assert.equal(event.instructorName, 'Jan Instruktor');
        assert.equal(event.isBlocking, true);
    });

    it('collapses empty optional text to undefined', () => {
        const event = toScheduleCalendarEventBase(sourceEvent());

        assert.equal(event.subtitle, undefined);
        assert.equal(event.note, undefined);
    });

    it('keeps optional text that carries a value', () => {
        const event = toScheduleCalendarEventBase(
            sourceEvent({ subtitle: 'Kategoria B', note: 'Odbiór spod domu' }),
        );

        assert.equal(event.subtitle, 'Kategoria B');
        assert.equal(event.note, 'Odbiór spod domu');
    });

    it('derives the card texture from the lesson status', () => {
        assert.equal(
            toScheduleCalendarEventBase(sourceEvent({ status: 'proposed' }))
                .pattern,
            'dashed',
        );
        assert.equal(
            toScheduleCalendarEventBase(sourceEvent({ status: 'no_show' }))
                .pattern,
            'hatched',
        );
        assert.equal(
            toScheduleCalendarEventBase(sourceEvent()).pattern,
            undefined,
        );
    });

    it('leaves a non-lesson event without a texture', () => {
        const event = toScheduleCalendarEventBase(
            sourceEvent({ type: 'bookable_slot', status: 'proposed' }),
        );

        assert.equal(event.pattern, undefined);
    });

    it('does not decide the visual role, which stays with the caller', () => {
        assert.equal(
            toScheduleCalendarEventBase(sourceEvent()).visualRole,
            undefined,
        );
    });
});

describe('toLessonCalendarLegend', () => {
    it('keeps the filter fields, adds the caller tone and appends the texture key', () => {
        const legend = toLessonCalendarLegend(
            [
                { type: 'lesson', label: 'Jazda' },
                { type: 'bookable_slot', label: 'Wolny termin' },
            ],
            new Map([['lesson', 'primary']]),
        );

        assert.deepEqual(legend, [
            { type: 'lesson', label: 'Jazda', tone: 'primary' },
            { type: 'bookable_slot', label: 'Wolny termin' },
            { type: 'lesson_proposed', label: 'Propozycja', pattern: 'dashed' },
            {
                type: 'lesson_no_show',
                label: 'Nieobecność',
                pattern: 'hatched',
            },
        ]);
    });

    it('drops backend-only flags the shared legend contract has no field for', () => {
        const backendLegend = [
            { type: 'lesson', label: 'Jazda', defaultHidden: true },
        ];

        const [item] = toLessonCalendarLegend(backendLegend, new Map());

        assert.deepEqual(item, { type: 'lesson', label: 'Jazda' });
    });
});

describe('buildScheduleCalendarEventDetails', () => {
    it('keeps rows in the declared order', () => {
        const details = buildScheduleCalendarEventDetails([
            { label: 'Szkoła', value: 'Autowera' },
            { label: 'Rola', value: 'Kursant' },
        ]);

        assert.deepEqual(details, [
            { label: 'Szkoła', value: 'Autowera' },
            { label: 'Rola', value: 'Kursant' },
        ]);
    });

    it('drops rows with no value and rows the backend left empty', () => {
        const details = buildScheduleCalendarEventDetails([
            { label: 'Szkoła', value: 'Autowera' },
            { label: 'Rola', value: undefined },
            { label: 'Pojazd', value: '' },
        ]);

        assert.deepEqual(details, [{ label: 'Szkoła', value: 'Autowera' }]);
    });

    it('returns an empty list when the event has nothing to show', () => {
        assert.deepEqual(
            buildScheduleCalendarEventDetails([
                { label: 'Pojazd', value: undefined },
            ]),
            [],
        );
    });
});
