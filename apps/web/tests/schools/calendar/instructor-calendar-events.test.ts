import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getScheduleCalendarEventCollisionLayouts } from '@/components/schedule-calendar/layout';
import type { ScheduleCalendarEvent } from '@/components/schedule-calendar/types';

import { toInstructorCalendarEvents } from '@/app/(dashboard)/szkoly/[slug]/calendar/lib/schedule-drag';
import type { SchoolCalendarEvent } from '@/app/(dashboard)/szkoly/[slug]/lib/schemas/calendar';
import type { WeeklyAvailability } from '@/lib/time';

const CLOSED = { enabled: false, ranges: [] };
// 2026-07-11 is a Saturday.
const SATURDAY = '2026-07-11';

const weekly: WeeklyAvailability = {
    MONDAY: { ...CLOSED },
    TUESDAY: { ...CLOSED },
    WEDNESDAY: { ...CLOSED },
    THURSDAY: { ...CLOSED },
    FRIDAY: { ...CLOSED },
    SATURDAY: { enabled: true, ranges: [{ from: '09:00', to: '13:00' }] },
    SUNDAY: { ...CLOSED },
};

type InstructorCalendarEvent = ScheduleCalendarEvent &
    Pick<
        SchoolCalendarEvent,
        'type' | 'isBlocking' | 'source' | 'instructorUuid'
    >;

const event = (
    overrides: Partial<InstructorCalendarEvent>,
): InstructorCalendarEvent => ({
    uuid: 'event',
    type: 'lesson',
    isBlocking: true,
    source: 'lesson',
    instructorUuid: '00000000-0000-4000-8000-000000000002',
    date: SATURDAY,
    startsAt: new Date(`${SATURDAY}T09:00:00`),
    startTime: '09:00',
    endTime: '10:00',
    title: 'Jazda',
    tone: 'primary',
    ...overrides,
});

const ownSchedule = event({
    uuid: 'schedule',
    type: 'availability_segment',
    startTime: '09:00',
    endTime: '13:00',
    title: 'Dostępność',
    tone: 'success',
    manageable: true,
    isBlocking: false,
    source: 'weekly_availability',
    visualRole: 'background',
});

const lesson = (uuid: string, startTime: string, endTime: string) =>
    event({ uuid, startTime, endTime });

const collisionsOf = (events: InstructorCalendarEvent[]) =>
    new Map(
        getScheduleCalendarEventCollisionLayouts(
            toInstructorCalendarEvents(events, {
                selfScoped: true,
                weeklyAvailability: weekly,
                dateExceptions: [],
            }),
        ).map((layout) => [layout.event.uuid, layout.isColliding]),
    );

describe("the instructor's own schedule in their calendar", () => {
    it('is an editable layer under a lesson inside it, not a collision', () => {
        const collisions = collisionsOf([
            ownSchedule,
            lesson('lesson', '10:00', '11:30'),
        ]);

        assert.equal(collisions.get('schedule'), false);
        assert.equal(collisions.get('lesson'), false);
    });

    it('still flags two lessons that overlap', () => {
        const collisions = collisionsOf([
            ownSchedule,
            lesson('first', '10:00', '11:30'),
            lesson('second', '11:00', '12:30'),
        ]);

        assert.equal(collisions.get('first'), true);
        assert.equal(collisions.get('second'), true);
        assert.equal(collisions.get('schedule'), false);
    });

    it('keeps an own block in the foreground, where a lesson inside it is a real conflict', () => {
        const [block] = toInstructorCalendarEvents(
            [
                event({
                    uuid: '00000000-0000-4000-8000-000000000001',
                    type: 'availability_segment',
                    source: 'availability_exception',
                    startTime: '09:00',
                    endTime: '13:00',
                    isBlocking: true,
                }),
            ],
            {
                selfScoped: true,
                weeklyAvailability: weekly,
                dateExceptions: [
                    {
                        uuid: '00000000-0000-4000-8000-000000000001',
                        date: new Date(`${SATURDAY}T00:00:00`),
                        from: '09:00',
                        to: '13:00',
                        isAvailable: false,
                        note: 'Urlop',
                    },
                ],
            },
        );

        assert.equal(block?.visualRole, 'event');
    });
});
