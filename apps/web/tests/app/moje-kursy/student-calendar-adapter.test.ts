import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    canReserveSlotForReschedule,
    getBookableDaysMonthRange,
    getNextFreeSlotSearchRange,
    getStudentScheduleCalendarEventDetails,
    toStudentScheduleCalendarEvents,
} from '@/app/(dashboard)/moje-kursy/calendar/student-calendar-adapter';
import type { StudentCalendarEvent } from '@/app/(dashboard)/moje-kursy/calendar/student-calendar-schemas';

const makeSlotEvent = (
    overrides: Partial<StudentCalendarEvent> = {},
): StudentCalendarEvent => ({
    type: 'bookable_slot',
    uuid: 'slot-1',
    date: '2026-07-01',
    startsAt: new Date('2026-07-01T10:00:00+02:00'),
    endsAt: new Date('2026-07-01T11:30:00+02:00'),
    startTime: '10:00',
    endTime: '11:30',
    title: 'Wolny termin',
    subtitle: 'Toyota Yaris · WI 10001',
    status: 'bookable',
    statusLabel: 'Możesz zarezerwować',
    tone: 'success',
    note: '',
    isBlocking: false,
    source: 'bookable_slot',
    instructorUuid: 'instr-1',
    instructorName: 'Adam Instruktor',
    vehicleName: 'Toyota Yaris · WI 10001',
    bookableSlotUuid: 'slot-1',
    vehicleUuid: 'veh-1',
    durationMinutes: 90,
    durationPracticeUnits: 1.5,
    canReserve: true,
    ...overrides,
});

const makeLessonEvent = (
    overrides: Partial<StudentCalendarEvent> = {},
): StudentCalendarEvent => ({
    type: 'lesson',
    uuid: 'lesson-1',
    date: '2026-07-01',
    startsAt: new Date('2026-07-01T12:00:00+02:00'),
    endsAt: new Date('2026-07-01T13:00:00+02:00'),
    startTime: '12:00',
    endTime: '13:00',
    durationMinutes: 60,
    durationPracticeUnits: 1,
    title: 'Twoja jazda',
    subtitle: 'Adam Instruktor · Toyota Yaris · WI 10001',
    status: 'scheduled',
    statusLabel: 'Zaplanowana i potwierdzona',
    tone: 'primary',
    note: 'Plac manewrowy',
    isBlocking: true,
    source: 'lesson',
    instructorUuid: 'instr-1',
    instructorName: 'Adam Instruktor',
    vehicleName: 'Toyota Yaris · WI 10001',
    category: 'B',
    isOwnLesson: true,
    ...overrides,
});

describe('toStudentScheduleCalendarEvents', () => {
    it('maps a bookable slot to a foreground calendar event keeping reservation metadata', () => {
        const [event] = toStudentScheduleCalendarEvents([makeSlotEvent()]);
        assert.ok(event);

        assert.equal(event.type, 'bookable_slot');
        assert.equal(event.kindLabel, 'Wolny termin');
        assert.equal(event.visualRole, 'event');
        assert.equal(event.bookableSlotUuid, 'slot-1');
        assert.equal(event.canReserve, true);
        assert.equal(event.durationMinutes, 90);
        assert.ok(event.startsAt instanceof Date);
    });

    it('drops empty notes so the drawer does not render an empty note section', () => {
        const [event] = toStudentScheduleCalendarEvents([
            makeSlotEvent({ note: '' }),
        ]);
        assert.ok(event);

        assert.equal(event.note, undefined);
    });

    it('labels lessons with the lesson kind', () => {
        const [event] = toStudentScheduleCalendarEvents([makeLessonEvent()]);
        assert.ok(event);

        assert.equal(event.kindLabel, 'Jazda');
        assert.equal(event.note, 'Plac manewrowy');
    });

    it('carries the lesson length the backend sends', () => {
        const [event] = toStudentScheduleCalendarEvents([makeLessonEvent()]);
        assert.ok(event);

        assert.equal(event.durationMinutes, 60);
        assert.equal(event.durationPracticeUnits, 1);
        assert.equal(event.isOwnLesson, true);
    });

    it('reads two hours for 02:15-03:15 on the night the clocks go back', () => {
        const [event] = toStudentScheduleCalendarEvents([
            makeLessonEvent({
                date: '2026-10-25',
                startsAt: new Date('2026-10-25T02:15:00+02:00'),
                endsAt: new Date('2026-10-25T03:15:00+01:00'),
                startTime: '02:15',
                endTime: '03:15',
                durationMinutes: 120,
            }),
        ]);
        assert.ok(event);

        assert.equal(event.durationMinutes, 120);
        const length = getStudentScheduleCalendarEventDetails(event).find(
            (detail) => detail.label === 'Długość jazdy',
        );
        assert.equal(length?.value, '2 godz.');
    });
});

describe('canReserveSlotForReschedule', () => {
    it('counts the hours of the lesson being moved back into the limit', () => {
        assert.equal(
            canReserveSlotForReschedule({
                slotUnits: 1.5,
                bookableUnits: 0,
                rescheduledUnits: 1.5,
            }),
            true,
        );
        assert.equal(
            canReserveSlotForReschedule({
                slotUnits: 2,
                bookableUnits: 0.25,
                rescheduledUnits: 1.5,
            }),
            false,
        );
    });

    it('lets a slot that equals the limit through despite float sums', () => {
        // 0.7 + 0.1 is 0.7999999999999999 in floating point.
        assert.equal(
            canReserveSlotForReschedule({
                slotUnits: 0.8,
                bookableUnits: 0.7,
                rescheduledUnits: 0.1,
            }),
            true,
        );
    });
});

describe('getStudentScheduleCalendarEventDetails', () => {
    it('lists vehicle and duration, leaving the instructor to the sheet summary', () => {
        const [event] = toStudentScheduleCalendarEvents([makeSlotEvent()]);
        assert.ok(event);
        const details = getStudentScheduleCalendarEventDetails(event);

        assert.deepEqual(details, [
            { label: 'Pojazd', value: 'Toyota Yaris · WI 10001' },
            { label: 'Długość jazdy', value: '1,5 godz.' },
        ]);
    });

    it('formats whole-hour durations without decimals', () => {
        const [event] = toStudentScheduleCalendarEvents([
            makeSlotEvent({ durationMinutes: 120 }),
        ]);
        assert.ok(event);
        const duration = getStudentScheduleCalendarEventDetails(event).find(
            (detail) => detail.label === 'Długość jazdy',
        );
        assert.ok(duration);

        assert.equal(duration.value, '2 godz.');
    });
});

describe('getNextFreeSlotSearchRange', () => {
    it('searches the 31 days after a current week', () => {
        assert.deepEqual(
            getNextFreeSlotSearchRange(
                new Date(2026, 9, 18),
                new Date(2026, 9, 15, 10, 0),
            ),
            { dateFrom: '2026-10-19', dateTo: '2026-11-18' },
        );
    });

    it('searches from today when the week is already over', () => {
        assert.deepEqual(
            getNextFreeSlotSearchRange(
                new Date(2026, 9, 4),
                new Date(2026, 9, 15, 10, 0),
            ),
            { dateFrom: '2026-10-15', dateTo: '2026-11-14' },
        );
    });
});

describe('getBookableDaysMonthRange', () => {
    it('asks for the whole month the picker shows, leap day included', () => {
        assert.deepEqual(getBookableDaysMonthRange(new Date(2028, 1, 14)), {
            dateFrom: '2028-02-01',
            dateTo: '2028-02-29',
        });
    });
});
