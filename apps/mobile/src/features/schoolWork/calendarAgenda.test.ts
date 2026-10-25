import { toISODate } from '@/lib/date';

import { isDrive } from './SchoolAgendaRows';
import {
    addDays,
    formatWeekRange,
    groupEventsByDay,
    startOfWeek,
} from './calendarAgenda';
import { type CalendarEvent } from './calendarApi';

const event = (overrides: Partial<CalendarEvent>): CalendarEvent => ({
    type: 'lesson',
    uuid: 'e-1',
    date: '2026-01-05',
    startTime: '10:00',
    endTime: '11:00',
    durationMinutes: 60,
    title: 'Jan Kowalski',
    subtitle: '',
    // The backend's own state, which the week agenda counts and marks by.
    status: 'scheduled',
    statusLabel: '',
    tone: 'primary',
    ...overrides,
});

describe('week helpers', () => {
    it('startOfWeek returns the Monday of the week (Poland convention)', () => {
        // 2026-01-07 is a Wednesday; its Monday is 2026-01-05.
        expect(toISODate(startOfWeek(new Date(2026, 0, 7)))).toBe('2026-01-05');
        // Sunday belongs to the same Monday-started week, not the next.
        expect(toISODate(startOfWeek(new Date(2026, 0, 11)))).toBe(
            '2026-01-05',
        );
        // Idempotent on a Monday.
        const monday = startOfWeek(new Date(2026, 0, 7));
        expect(startOfWeek(monday)).toEqual(monday);
    });

    it('addDays crosses month boundaries', () => {
        expect(toISODate(addDays(new Date(2026, 0, 30), 3))).toBe('2026-02-02');
    });

    it('formatWeekRange shows the Mon-Sun span', () => {
        expect(formatWeekRange(new Date(2026, 0, 5))).toBe(
            '05.01 - 11.01.2026',
        );
    });
});

describe('groupEventsByDay', () => {
    it('groups by day ascending, sorts events by start time, drops empty days', () => {
        const days = groupEventsByDay([
            event({ uuid: 'a', date: '2026-01-06', startTime: '14:00' }),
            event({ uuid: 'b', date: '2026-01-05', startTime: '10:00' }),
            event({ uuid: 'c', date: '2026-01-06', startTime: '09:00' }),
        ]);

        expect(days.map((day) => day.date)).toEqual([
            '2026-01-05',
            '2026-01-06',
        ]);
        // Within a day, ascending by start time.
        expect(days[1]?.events.map((e) => e.uuid)).toEqual(['c', 'a']);
    });

    it('returns an empty list for no events', () => {
        expect(groupEventsByDay([])).toEqual([]);
    });
});

describe('isDrive', () => {
    it('counts a confirmed lesson past its time, awaiting its entry, as a drive', () => {
        expect(isDrive(event({ status: 'awaiting_school_confirmation' }))).toBe(
            true,
        );
        expect(isDrive(event({ status: 'cancelled' }))).toBe(false);
    });
});
