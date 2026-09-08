import { groupByDay } from '@/lib/groupByDay';
import { mockFetchJson } from '@/test';

import { buildCalendarRangePath, fetchCalendarRange } from './api';
import { defaultVisibleTypes, getEventCourseUuid } from './events';

/**
 * L26-MOB-D01: one calendar across every school this person belongs to.
 *
 * The fixtures below are real rows from the running backend, which is how the
 * source-context trap was found: a learner's lesson carries `course`, not
 * `enrollment`, and following the wrong one would open somebody else's course.
 */
const LESSON = {
    type: 'student_lesson',
    uuid: 'lesson-1',
    date: '2026-08-03',
    startTime: '16:00',
    endTime: '17:30',
    title: 'Jazda praktyczna',
    subtitle: '',
    status: 'scheduled',
    statusLabel: 'Zaplanowana',
    tone: 'primary',
    schoolName: 'AUTOWERA',
    instructorName: 'Jan Testowy',
    sourceContextKind: 'course',
    sourceContextUuid: '7d12bf4b-45dc-492c-8d0e-70c12b4c90bb',
};

const INSTRUCTOR_SHIFT = {
    ...LESSON,
    type: 'instructor_availability',
    uuid: 'shift-1',
    startTime: '08:00',
    endTime: '12:00',
    title: 'Grafik instruktora',
    sourceContextKind: 'school',
    sourceContextUuid: 'b3516097-318e-4164-827b-83b6c0ce2c6e',
};

const LEGEND = [
    { type: 'student_lesson', label: 'Twoje jazdy', defaultHidden: false },
    {
        type: 'student_bookable_slot',
        label: 'Wolne terminy',
        defaultHidden: true,
    },
    {
        type: 'instructor_availability',
        label: 'Twój grafik',
        defaultHidden: true,
    },
];

describe('buildCalendarRangePath', () => {
    it('asks for the window the screen shows', () => {
        expect(buildCalendarRangePath('2026-08-02', '2026-08-15')).toBe(
            '/api/v1/schools/calendar/range/?dateFrom=2026-08-02&dateTo=2026-08-15',
        );
    });
});

describe('fetchCalendarRange', () => {
    it('parses the response the backend really sends', async () => {
        mockFetchJson({
            dateFrom: '2026-08-02',
            dateTo: '2026-08-15',
            timezone: 'Europe/Warsaw',
            events: [LESSON, INSTRUCTOR_SHIFT],
            legend: LEGEND,
        });

        const range = await fetchCalendarRange('2026-08-02', '2026-08-15');

        expect(range.events).toHaveLength(2);
        expect(range.timezone).toBe('Europe/Warsaw');
    });
});

describe('defaultVisibleTypes', () => {
    it('hides the layers the backend marks as background', () => {
        // On a laptop the free slots are a background the eye skips; on a phone
        // they would be most of the list.
        expect(defaultVisibleTypes(LEGEND)).toEqual(['student_lesson']);
    });
});

describe('groupByDay', () => {
    it('orders days and, inside a day, the hours', () => {
        const days = groupByDay([
            { ...LESSON, date: '2026-08-04', startTime: '09:00' },
            { ...LESSON, date: '2026-08-03', startTime: '16:00' },
            { ...LESSON, date: '2026-08-03', startTime: '08:00' },
        ]);

        expect(days.map((day) => day.date)).toEqual([
            '2026-08-03',
            '2026-08-04',
        ]);
        expect(days[0].events.map((event) => event.startTime)).toEqual([
            '08:00',
            '16:00',
        ]);
    });

    it('leaves out a day with nothing in it', () => {
        // An empty heading over a gap makes the list longer without making it
        // say more: the next heading already says nothing happens until then.
        const days = groupByDay([LESSON]);

        expect(days).toHaveLength(1);
    });
});

describe('getEventCourseUuid', () => {
    it('follows a learner lesson to its course', () => {
        expect(getEventCourseUuid(LESSON)).toBe(
            '7d12bf4b-45dc-492c-8d0e-70c12b4c90bb',
        );
    });

    it('refuses to follow a row whose context is a school', () => {
        // The trap this test exists for: an instructor's own shift carries a
        // school uuid in the same field, and opening /kurs/<school uuid> would
        // be a 404 at best.
        expect(getEventCourseUuid(INSTRUCTOR_SHIFT)).toBeNull();
    });

    it('refuses a course context with no uuid', () => {
        expect(
            getEventCourseUuid({ ...LESSON, sourceContextUuid: '' }),
        ).toBeNull();
    });
});
