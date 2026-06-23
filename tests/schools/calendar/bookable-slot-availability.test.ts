import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getBookableSlotAvailabilityStatus } from '@/app/(dashboard)/szkoly/[uuid]/_calendar/components/bookable-slot-availability';

import type { SchoolCalendarEvent } from '@/app/(dashboard)/szkoly/[uuid]/lib/calendar-schemas';

const instructorUuid = '00000000-0000-4000-8000-000000000001';
const otherInstructorUuid = '00000000-0000-4000-8000-000000000002';

const makeEvent = (
    overrides: Partial<SchoolCalendarEvent>,
): SchoolCalendarEvent => ({
    type: 'lesson',
    uuid: 'event-1',
    date: '2026-06-23',
    startsAt: new Date('2026-06-23T09:00:00.000Z'),
    endsAt: new Date('2026-06-23T10:30:00.000Z'),
    startTime: '09:00',
    endTime: '10:30',
    title: 'Lekcja',
    subtitle: '',
    status: 'scheduled',
    statusLabel: 'Zaplanowana',
    tone: 'primary',
    note: '',
    isBlocking: true,
    source: 'seed',
    instructorUuid,
    instructorName: 'Adam Instruktor',
    ...overrides,
});

describe('bookable slot availability status', () => {
    it('marks a range inside instructor availability as available', () => {
        const status = getBookableSlotAvailabilityStatus({
            calendarInstructorUuid: instructorUuid,
            selectedInstructorUuid: instructorUuid,
            date: '2026-06-23',
            startTime: '13:00',
            endTime: '14:30',
            calendarEvents: [
                makeEvent({
                    type: 'instructor_availability',
                    title: 'Dostępność',
                    startTime: '12:00',
                    endTime: '18:00',
                    isBlocking: false,
                }),
            ],
        });

        assert.equal(status.kind, 'success');
    });

    it('warns when a range is outside visible availability', () => {
        const status = getBookableSlotAvailabilityStatus({
            calendarInstructorUuid: instructorUuid,
            selectedInstructorUuid: instructorUuid,
            date: '2026-06-23',
            startTime: '18:00',
            endTime: '19:30',
            calendarEvents: [
                makeEvent({
                    type: 'instructor_availability',
                    title: 'Dostępność',
                    startTime: '12:00',
                    endTime: '18:00',
                    isBlocking: false,
                }),
            ],
        });

        assert.equal(status.kind, 'warning');
    });

    it('reports collisions with blocking events', () => {
        const status = getBookableSlotAvailabilityStatus({
            calendarInstructorUuid: instructorUuid,
            selectedInstructorUuid: instructorUuid,
            date: '2026-06-23',
            startTime: '13:00',
            endTime: '14:30',
            calendarEvents: [
                makeEvent({
                    type: 'instructor_availability',
                    title: 'Dostępność',
                    startTime: '12:00',
                    endTime: '18:00',
                    isBlocking: false,
                }),
                makeEvent({
                    type: 'lesson',
                    title: 'Jazda z kursantem',
                    startTime: '13:30',
                    endTime: '15:00',
                    isBlocking: true,
                }),
            ],
        });

        assert.equal(status.kind, 'destructive');
        assert.match(status.description, /Jazda z kursantem/);
    });

    it('does not show stale availability after instructor change outside the current calendar context', () => {
        const status = getBookableSlotAvailabilityStatus({
            calendarInstructorUuid: instructorUuid,
            selectedInstructorUuid: otherInstructorUuid,
            date: '2026-06-23',
            startTime: '13:00',
            endTime: '14:30',
            calendarEvents: [
                makeEvent({
                    type: 'instructor_availability',
                    title: 'Dostępność',
                    startTime: '12:00',
                    endTime: '18:00',
                    isBlocking: false,
                }),
            ],
        });

        assert.equal(status.kind, 'muted');
    });
});
