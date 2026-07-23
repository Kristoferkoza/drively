import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getSchoolScheduleCalendarKindLabel,
    getSchoolScheduleCalendarVisualRole,
    withSchoolScheduleCalendarVisualRoles,
} from '@/app/(dashboard)/szkoly/[slug]/lib/calendar-visual-role';

describe('school calendar visual roles', () => {
    it('renders school extra availability and instructor availability as distinct roles', () => {
        assert.equal(
            getSchoolScheduleCalendarVisualRole({
                type: 'school_extra_availability',
            }),
            'event',
        );
        assert.equal(
            getSchoolScheduleCalendarVisualRole({
                type: 'instructor_availability',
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
            getSchoolScheduleCalendarKindLabel({ type: 'lesson' }),
            'Lekcja',
        );
        assert.equal(
            getSchoolScheduleCalendarKindLabel({ type: 'bookable_slot' }),
            'Slot',
        );
        assert.equal(
            getSchoolScheduleCalendarKindLabel({
                type: 'instructor_unavailable',
            }),
            'Niedostępność',
        );
        assert.equal(
            getSchoolScheduleCalendarKindLabel({
                type: 'school_extra_availability',
            }),
            'Dodatkowa dostępność szkoły',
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
                title: 'Slot do rezerwacji',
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
        assert.equal(event?.kindLabel, 'Slot');
    });
});
