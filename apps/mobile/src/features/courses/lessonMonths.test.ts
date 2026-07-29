import { type CourseLesson } from './api';
import {
    groupLessonsByDay,
    monthOf,
    shiftMonth,
    summariseMonth,
} from './lessonMonths';

const lesson = (overrides: Partial<CourseLesson> = {}): CourseLesson =>
    ({
        type: 'lesson',
        uuid: 'lesson-1',
        date: '2026-07-15',
        startTime: '09:00',
        endTime: '10:30',
        title: 'Jazda',
        subtitle: '',
        status: 'scheduled',
        statusLabel: 'Zaplanowana',
        tone: 'primary',
        note: '',
        instructorName: 'Marek Zając',
        ...overrides,
    }) as CourseLesson;

describe('monthOf', () => {
    it('spans the whole calendar month, which the endpoint accepts as one call', () => {
        const july = monthOf(new Date(2026, 6, 15));

        expect(july.dateFrom).toBe('2026-07-01');
        expect(july.dateTo).toBe('2026-07-31');
        expect(july.label).toBe('lipiec 2026');
    });

    it('gets the length of February from the calendar, not from a table', () => {
        expect(monthOf(new Date(2026, 1, 10)).dateTo).toBe('2026-02-28');
        expect(monthOf(new Date(2028, 1, 10)).dateTo).toBe('2028-02-29');
    });
});

describe('shiftMonth', () => {
    it('crosses the year boundary in both directions', () => {
        const january = monthOf(new Date(2026, 0, 20));

        expect(shiftMonth(january, -1).label).toBe('grudzień 2025');
        expect(shiftMonth(january, 12).label).toBe('styczeń 2027');
    });

    it('does not carry the day of the month into the next one', () => {
        // Shifting from the 31st with a naive setMonth lands in the month after
        // next whenever the neighbour is shorter.
        const january = monthOf(new Date(2026, 0, 31));

        expect(shiftMonth(january, 1).label).toBe('luty 2026');
    });
});

describe('groupLessonsByDay', () => {
    it('orders days and, inside a day, start times', () => {
        const sections = groupLessonsByDay([
            lesson({ uuid: 'b', date: '2026-07-16', startTime: '08:00' }),
            lesson({ uuid: 'c', date: '2026-07-15', startTime: '14:00' }),
            lesson({ uuid: 'a', date: '2026-07-15', startTime: '09:00' }),
        ]);

        expect(sections.map((section) => section.date)).toEqual([
            '2026-07-15',
            '2026-07-16',
        ]);
        expect(sections[0]?.data.map((item) => item.uuid)).toEqual(['a', 'c']);
    });
});

describe('summariseMonth', () => {
    it('counts what happened apart from what is still coming', () => {
        const summary = summariseMonth([
            lesson({ uuid: '1', status: 'completed' }),
            lesson({ uuid: '2', status: 'completed' }),
            lesson({ uuid: '3', status: 'scheduled' }),
        ]);

        expect(summary).toBe('2 odbyte · 1 zaplanowana');
    });

    it('does not count a lesson that never happened as one that did', () => {
        // Cancelled and expired lessons share a muted tone with nothing in
        // particular, which is why the count reads the domain status.
        const summary = summariseMonth([
            lesson({ uuid: '1', status: 'cancelled', tone: 'muted' }),
            lesson({ uuid: '2', status: 'expired', tone: 'muted' }),
            lesson({ uuid: '3', status: 'no_show', tone: 'destructive' }),
        ]);

        expect(summary).toBe('');
    });

    it('counts an unconfirmed proposal as something still ahead', () => {
        expect(summariseMonth([lesson({ status: 'proposed' })])).toBe(
            '1 zaplanowana',
        );
    });

    it('says nothing about an empty month', () => {
        expect(summariseMonth([])).toBe('');
    });
});
