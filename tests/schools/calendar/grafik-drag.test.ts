import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { ScheduleCalendarEvent } from '@/components/schedule-calendar';

import {
    buildGrafikDragSubmission,
    buildWeeklyAvailabilityFormData,
    isOwnWeeklyGrafikEditable,
} from '@/app/(dashboard)/szkoly/[uuid]/_calendar/lib/grafik-drag';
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

const grafikEvent = (
    overrides: Partial<ScheduleCalendarEvent> = {},
): ScheduleCalendarEvent => ({
    uuid: 'slot-1',
    type: 'instructor_availability',
    date: MONDAY,
    startsAt: new Date(`${MONDAY}T13:00:00`),
    startTime: '13:00',
    endTime: '19:00',
    title: 'Dostępność',
    tone: 'success',
    manageable: true,
    ...overrides,
});

describe('isOwnWeeklyGrafikEditable', () => {
    it('is true for an own weekly-derived availability block when self-scoped', () => {
        assert.equal(
            isOwnWeeklyGrafikEditable(grafikEvent(), {
                selfScoped: true,
                weeklyAvailability: weekly(),
            }),
            true,
        );
    });

    it('is false when not self-scoped', () => {
        assert.equal(
            isOwnWeeklyGrafikEditable(grafikEvent(), {
                selfScoped: false,
                weeklyAvailability: weekly(),
            }),
            false,
        );
    });

    it('is false for a non-availability event', () => {
        assert.equal(
            isOwnWeeklyGrafikEditable(grafikEvent({ type: 'lesson' }), {
                selfScoped: true,
                weeklyAvailability: weekly(),
            }),
            false,
        );
    });

    it('is false when the range does not match a weekly slot (e.g. a date-exception)', () => {
        assert.equal(
            isOwnWeeklyGrafikEditable(
                grafikEvent({ startTime: '20:00', endTime: '21:00' }),
                { selfScoped: true, weeklyAvailability: weekly() },
            ),
            false,
        );
    });

    it('is false when weeklyAvailability is null', () => {
        assert.equal(
            isOwnWeeklyGrafikEditable(grafikEvent(), {
                selfScoped: true,
                weeklyAvailability: null,
            }),
            false,
        );
    });
});

describe('buildGrafikDragSubmission', () => {
    it('weekly choice replaces the matching weekday range (resize)', () => {
        const result = buildGrafikDragSubmission({
            draft: {
                event: grafikEvent(),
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
        const result = buildGrafikDragSubmission({
            draft: {
                event: grafikEvent(),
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

    it('oneTime choice returns a closure of the original + extra of the new range', () => {
        const result = buildGrafikDragSubmission({
            draft: {
                event: grafikEvent(),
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
                to: '19:00',
                isAvailable: false,
                note: '',
            },
            {
                date: MONDAY,
                from: '14:00',
                to: '20:00',
                isAvailable: true,
                note: '',
            },
        ]);
    });
});

describe('buildWeeklyAvailabilityFormData', () => {
    it('serializes the grid into the day.enabled / day.ranges.i.from|to shape', () => {
        const fd = buildWeeklyAvailabilityFormData('school-1', weekly());
        assert.equal(fd.get('schoolUuid'), 'school-1');
        assert.equal(fd.get('MONDAY.enabled'), 'true');
        assert.equal(fd.get('MONDAY.ranges.0.from'), '13:00');
        assert.equal(fd.get('MONDAY.ranges.0.to'), '19:00');
        assert.equal(fd.get('TUESDAY.enabled'), 'false');
        assert.equal(fd.get('WEDNESDAY.ranges.0.from'), '09:00');
    });
});
