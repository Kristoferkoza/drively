import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getSchoolScheduleCalendarKindLabel,
    getSchoolScheduleCalendarVisualRole,
    isSchoolAvailabilityEvent,
    withSchoolScheduleCalendarVisualRoles,
} from '@/app/(dashboard)/szkoly/[slug]/lib/calendar-visual-role';

describe('school calendar visual roles', () => {
    it('renders every resolved availability segment as a background overlay', () => {
        assert.equal(
            getSchoolScheduleCalendarVisualRole({
                type: 'availability_segment',
            }),
            'background-overlay',
        );
        assert.equal(
            getSchoolScheduleCalendarVisualRole({ type: 'bookable_slot' }),
            'event',
        );
    });

    it('adds short kind labels to school-domain calendar events', () => {
        assert.equal(
            getSchoolScheduleCalendarKindLabel({
                type: 'lesson',
                isBlocking: false,
            }),
            'Lekcja',
        );
        assert.equal(
            getSchoolScheduleCalendarKindLabel({
                type: 'bookable_slot',
                isBlocking: false,
            }),
            'Wolny termin',
        );
        assert.equal(
            getSchoolScheduleCalendarKindLabel({
                type: 'availability_segment',
                isBlocking: true,
            }),
            'Niedostępność',
        );
        assert.equal(
            getSchoolScheduleCalendarKindLabel({
                type: 'availability_segment',
                isBlocking: false,
            }),
            'Dostępność',
        );
    });

    it('keeps visual metadata reusable when decorating events', () => {
        const [event] = withSchoolScheduleCalendarVisualRoles([
            {
                uuid: 'slot-1',
                type: 'bookable_slot',
                date: '2026-07-06',
                startsAt: new Date('2026-07-06T08:00:00.000Z'),
                endsAt: new Date('2026-07-06T09:00:00.000Z'),
                startTime: '08:00',
                endTime: '09:00',
                durationMinutes: 60,
                title: 'Wolny termin do rezerwacji',
                subtitle: '',
                status: 'available',
                statusLabel: 'Dostępny',
                tone: 'success',
                note: '',
                isBlocking: true,
                source: 'bookable_slot',
                instructorUuid: null,
                instructorName: 'Jan Instruktor',
            },
        ]);

        assert.equal(event?.visualRole, 'event');
        assert.equal(event?.kindLabel, 'Wolny termin');
    });
});

describe('isSchoolAvailabilityEvent', () => {
    it('matches only availability segments without an instructor', () => {
        const instructorUuid = '00000000-0000-4000-8000-000000000001';

        assert.equal(
            isSchoolAvailabilityEvent({
                type: 'availability_segment',
                instructorUuid: null,
            }),
            true,
        );
        assert.equal(
            isSchoolAvailabilityEvent({
                type: 'availability_segment',
                instructorUuid,
            }),
            false,
        );
        assert.equal(
            isSchoolAvailabilityEvent({ type: 'lesson', instructorUuid: null }),
            false,
        );
        assert.equal(
            isSchoolAvailabilityEvent({
                type: 'bookable_slot',
                instructorUuid: null,
            }),
            false,
        );
    });
});
