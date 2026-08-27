import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { ScheduleCalendarEvent } from '@/components/schedule-calendar';

import {
    buildDateExceptionEditSubmission,
    buildScheduleDragSubmission,
    buildWeeklyAvailabilityFormData,
    isOwnDateExceptionEditable,
    isOwnWeeklyScheduleEditable,
} from '@/app/(dashboard)/szkoly/[slug]/calendar/lib/schedule-drag';
import type { AvailabilityDateException } from '@/lib/availability';
import type { WeeklyAvailability } from '@/lib/time';

const CLOSED = { enabled: false, ranges: [] };
// 2026-07-06 is a Monday.
const MONDAY = '2026-07-06';

const weekly = (): WeeklyAvailability => ({
    MONDAY: { enabled: true, ranges: [{ from: '13:00', to: '19:00' }] },
    TUESDAY: { ...CLOSED },
    WEDNESDAY: { enabled: true, ranges: [{ from: '09:00', to: '13:00' }] },
    THURSDAY: { ...CLOSED },
    FRIDAY: { ...CLOSED },
    SATURDAY: { ...CLOSED },
    SUNDAY: { ...CLOSED },
});

const scheduleEvent = (
    overrides: Partial<ScheduleCalendarEvent> = {},
): ScheduleCalendarEvent => ({
    uuid: 'slot-1',
    type: 'availability_segment',
    date: MONDAY,
    startsAt: new Date(`${MONDAY}T13:00:00`),
    startTime: '13:00',
    endTime: '19:00',
    title: 'Dostępność',
    tone: 'success',
    manageable: true,
    isBlocking: false,
    ...overrides,
});

describe('isOwnWeeklyScheduleEditable', () => {
    it('is true for an own weekly-derived availability block when self-scoped', () => {
        assert.equal(
            isOwnWeeklyScheduleEditable(scheduleEvent(), {
                selfScoped: true,
                weeklyAvailability: weekly(),
            }),
            true,
        );
    });

    it('is false when not self-scoped', () => {
        assert.equal(
            isOwnWeeklyScheduleEditable(scheduleEvent(), {
                selfScoped: false,
                weeklyAvailability: weekly(),
            }),
            false,
        );
    });

    it('is false for a non-availability event', () => {
        assert.equal(
            isOwnWeeklyScheduleEditable(scheduleEvent({ type: 'lesson' }), {
                selfScoped: true,
                weeklyAvailability: weekly(),
            }),
            false,
        );
    });

    it('is false when the range does not match a weekly slot (e.g. a date-exception)', () => {
        assert.equal(
            isOwnWeeklyScheduleEditable(
                scheduleEvent({ startTime: '20:00', endTime: '21:00' }),
                { selfScoped: true, weeklyAvailability: weekly() },
            ),
            false,
        );
    });

    it('is false when weeklyAvailability is null', () => {
        assert.equal(
            isOwnWeeklyScheduleEditable(scheduleEvent(), {
                selfScoped: true,
                weeklyAvailability: null,
            }),
            false,
        );
    });

    it('is false for a blocking segment even if its hours match the weekly range', () => {
        // A full-day urlop can coincidentally share its stored range with the
        // weekly schedule; isBlocking, not the (from, to) match alone, is what
        // must keep it out of "every week / this week" schedule-dragging.
        assert.equal(
            isOwnWeeklyScheduleEditable(scheduleEvent({ isBlocking: true }), {
                selfScoped: true,
                weeklyAvailability: weekly(),
            }),
            false,
        );
    });

    it('is false for a school-level segment even if its hours match the weekly range', () => {
        // instructorUuid: null marks a school-scoped segment (QA-001 F6); it
        // must never be treated as this instructor's own schedule, even when
        // its hours happen to coincide with one of their weekly ranges.
        assert.equal(
            isOwnWeeklyScheduleEditable(
                {
                    ...scheduleEvent(),
                    instructorUuid: null,
                } as ScheduleCalendarEvent,
                { selfScoped: true, weeklyAvailability: weekly() },
            ),
            false,
        );
    });
});

describe('buildScheduleDragSubmission', () => {
    it('weekly choice replaces the matching weekday range (resize)', () => {
        const result = buildScheduleDragSubmission({
            draft: {
                event: scheduleEvent(),
                mode: 'resize',
                newStartTime: '13:00',
                newEndTime: '20:00',
            },
            choice: 'weekly',
            weeklyAvailability: weekly(),
        });
        assert.equal(result.kind, 'weekly');
        if (result.kind !== 'weekly') return;
        assert.deepEqual(result.weeklyAvailability.MONDAY.ranges, [
            { from: '13:00', to: '20:00' },
        ]);
        // other days untouched
        assert.deepEqual(result.weeklyAvailability.WEDNESDAY.ranges, [
            { from: '09:00', to: '13:00' },
        ]);
    });

    it('weekly choice replaces the matching weekday range (move)', () => {
        const result = buildScheduleDragSubmission({
            draft: {
                event: scheduleEvent(),
                mode: 'move',
                newStartTime: '14:00',
                newEndTime: '20:00',
            },
            choice: 'weekly',
            weeklyAvailability: weekly(),
        });
        assert.equal(result.kind, 'weekly');
        if (result.kind !== 'weekly') return;
        assert.deepEqual(result.weeklyAvailability.MONDAY.ranges, [
            { from: '14:00', to: '20:00' },
        ]);
    });

    // oneTime uses DELTA semantics: closures for the vacated part (original − new)
    // and extras for the gained part (new − original). These are disjoint by
    // construction, so the backend's overlap validation accepts them, unlike a
    // full-original-closure + full-new-extra pair, which overlaps whenever the
    // ranges overlap (the normal move/resize case).

    it('oneTime move closes the vacated part and opens the gained part (both disjoint)', () => {
        const result = buildScheduleDragSubmission({
            draft: {
                event: scheduleEvent(),
                mode: 'move',
                newStartTime: '14:00',
                newEndTime: '20:00',
            },
            choice: 'oneTime',
            weeklyAvailability: weekly(),
        });
        assert.equal(result.kind, 'exceptions');
        if (result.kind !== 'exceptions') return;
        assert.deepEqual(result.exceptions, [
            {
                date: MONDAY,
                from: '13:00',
                to: '14:00',
                isAvailable: false,
                note: '',
            },
            {
                date: MONDAY,
                from: '19:00',
                to: '20:00',
                isAvailable: true,
                note: '',
            },
        ]);
    });

    it('oneTime extend (13-19 → 13-20) only opens the gained tail', () => {
        const result = buildScheduleDragSubmission({
            draft: {
                event: scheduleEvent(),
                mode: 'resize',
                newStartTime: '13:00',
                newEndTime: '20:00',
            },
            choice: 'oneTime',
            weeklyAvailability: weekly(),
        });
        assert.equal(result.kind, 'exceptions');
        if (result.kind !== 'exceptions') return;
        assert.deepEqual(result.exceptions, [
            {
                date: MONDAY,
                from: '19:00',
                to: '20:00',
                isAvailable: true,
                note: '',
            },
        ]);
    });

    it('oneTime shrink (13-19 → 13-17) only closes the vacated tail', () => {
        const result = buildScheduleDragSubmission({
            draft: {
                event: scheduleEvent(),
                mode: 'resize',
                newStartTime: '13:00',
                newEndTime: '17:00',
            },
            choice: 'oneTime',
            weeklyAvailability: weekly(),
        });
        assert.equal(result.kind, 'exceptions');
        if (result.kind !== 'exceptions') return;
        assert.deepEqual(result.exceptions, [
            {
                date: MONDAY,
                from: '17:00',
                to: '19:00',
                isAvailable: false,
                note: '',
            },
        ]);
    });

    it('oneTime disjoint move closes the whole original and opens the whole new range', () => {
        const result = buildScheduleDragSubmission({
            draft: {
                event: scheduleEvent(),
                mode: 'move',
                newStartTime: '20:00',
                newEndTime: '23:00',
            },
            choice: 'oneTime',
            weeklyAvailability: weekly(),
        });
        assert.equal(result.kind, 'exceptions');
        if (result.kind !== 'exceptions') return;
        assert.deepEqual(result.exceptions, [
            {
                date: MONDAY,
                from: '13:00',
                to: '19:00',
                isAvailable: false,
                note: '',
            },
            {
                date: MONDAY,
                from: '20:00',
                to: '23:00',
                isAvailable: true,
                note: '',
            },
        ]);
    });
});

const exceptionEvent = (
    overrides: Partial<ScheduleCalendarEvent> = {},
): ScheduleCalendarEvent =>
    ({
        ...scheduleEvent({
            uuid: 'exc-1',
            type: 'availability_segment',
            startTime: '10:00',
            endTime: '12:00',
            title: 'Niedostępność instruktora',
            note: 'Urlop',
            isBlocking: true,
            ...overrides,
        }),
        source: 'availability_exception',
    }) as ScheduleCalendarEvent;

const loadedExceptions = (uuids: string[]): AvailabilityDateException[] =>
    uuids.map((uuid) => ({
        uuid,
        date: new Date(`${MONDAY}T00:00:00`),
        from: '10:00',
        to: '12:00',
        isAvailable: false,
        note: 'Urlop',
    }));

describe('isOwnDateExceptionEditable', () => {
    it('is true for an own loaded date-exception block when self-scoped', () => {
        assert.equal(
            isOwnDateExceptionEditable(exceptionEvent(), {
                selfScoped: true,
                dateExceptions: loadedExceptions(['exc-1']),
            }),
            true,
        );
    });

    it('is true for an extra-availability exception (non-blocking segment + exception source)', () => {
        assert.equal(
            isOwnDateExceptionEditable(exceptionEvent({ isBlocking: false }), {
                selfScoped: true,
                dateExceptions: loadedExceptions(['exc-1']),
            }),
            true,
        );
    });

    it('is false when not self-scoped', () => {
        assert.equal(
            isOwnDateExceptionEditable(exceptionEvent(), {
                selfScoped: false,
                dateExceptions: loadedExceptions(['exc-1']),
            }),
            false,
        );
    });

    it('is false for a weekly-derived block (no exception source)', () => {
        assert.equal(
            isOwnDateExceptionEditable(scheduleEvent(), {
                selfScoped: true,
                dateExceptions: loadedExceptions(['slot-1']),
            }),
            false,
        );
    });

    it('is false when the uuid is not among the loaded exceptions', () => {
        assert.equal(
            isOwnDateExceptionEditable(exceptionEvent(), {
                selfScoped: true,
                dateExceptions: loadedExceptions(['other']),
            }),
            false,
        );
    });

    it('is false when the segment is narrower than the exception it came from', () => {
        // A partial override (QA-001) can shrink the drawn segment below the
        // exception's own stored range. Dragging that fragment would delete
        // the whole exception and only recreate the dragged slice, silently
        // losing the rest - so the fragment must not be offered as editable.
        assert.equal(
            isOwnDateExceptionEditable(
                exceptionEvent({ startTime: '10:00', endTime: '11:00' }),
                {
                    selfScoped: true,
                    dateExceptions: loadedExceptions(['exc-1']),
                },
            ),
            false,
        );
    });

    it('is false for a lesson event', () => {
        assert.equal(
            isOwnDateExceptionEditable(exceptionEvent({ type: 'lesson' }), {
                selfScoped: true,
                dateExceptions: loadedExceptions(['exc-1']),
            }),
            false,
        );
    });
});

describe('buildDateExceptionEditSubmission', () => {
    it('resizes a closure, preserving kind/note/date', () => {
        const result = buildDateExceptionEditSubmission({
            draft: {
                event: exceptionEvent(),
                mode: 'resize',
                newStartTime: '10:00',
                newEndTime: '14:00',
            },
        });
        assert.equal(result.removeUuid, 'exc-1');
        assert.deepEqual(result.create, {
            date: MONDAY,
            from: '10:00',
            to: '14:00',
            isAvailable: false,
            note: 'Urlop',
        });
    });

    it('moves an extra-availability exception (isAvailable derived from isBlocking)', () => {
        const result = buildDateExceptionEditSubmission({
            draft: {
                event: exceptionEvent({
                    isBlocking: false,
                    note: 'Dodatkowy termin',
                }),
                mode: 'move',
                newStartTime: '15:00',
                newEndTime: '17:00',
            },
        });
        assert.equal(result.removeUuid, 'exc-1');
        assert.deepEqual(result.create, {
            date: MONDAY,
            from: '15:00',
            to: '17:00',
            isAvailable: true,
            note: 'Dodatkowy termin',
        });
    });
});

describe('buildWeeklyAvailabilityFormData', () => {
    it('serializes the grid into the day.enabled / day.ranges.i.from|to shape', () => {
        const fd = buildWeeklyAvailabilityFormData('school-1', weekly());
        assert.equal(fd.get('schoolSlug'), 'school-1');
        assert.equal(fd.get('MONDAY.enabled'), 'true');
        assert.equal(fd.get('MONDAY.ranges.0.from'), '13:00');
        assert.equal(fd.get('MONDAY.ranges.0.to'), '19:00');
        assert.equal(fd.get('TUESDAY.enabled'), 'false');
        assert.equal(fd.get('WEDNESDAY.ranges.0.from'), '09:00');
    });
});
