import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getGlobalCalendarEventHref,
    getGlobalScheduleCalendarEventDetails,
    toGlobalScheduleCalendarEvents,
} from '@/app/(dashboard)/kalendarz/calendar/global-calendar-adapter';
import type { UserCalendarEvent } from '@/app/(dashboard)/kalendarz/calendar/global-calendar-schemas';

const makeTheorySessionEvent = (
    overrides: Partial<UserCalendarEvent> = {},
): UserCalendarEvent => ({
    type: 'student_theory_session',
    uuid: 'theory-1',
    date: '2026-08-17',
    startsAt: new Date('2026-08-17T17:00:00+02:00'),
    endsAt: new Date('2026-08-17T19:00:00+02:00'),
    startTime: '17:00',
    endTime: '19:00',
    title: 'Zajęcia teoretyczne',
    subtitle: 'Znaki drogowe · Sala 2, ul. Prosta 5',
    status: 'scheduled',
    statusLabel: 'Zaplanowane zajęcia',
    tone: 'info',
    note: '',
    isBlocking: false,
    source: 'theory_session',
    instructorUuid: null,
    instructorName: 'Szkoła',
    schoolUuid: 'school-1',
    schoolName: 'OSK Testowa',
    roleLabel: 'Kursant',
    sourceLabel: 'Kurs kat. B',
    manageable: false,
    sourceContextKind: 'course',
    sourceContextUuid: 'course-1',
    ...overrides,
});

describe('toGlobalScheduleCalendarEvents (student_theory_session)', () => {
    it('renders a theory session as a concrete foreground event, not a background layer', () => {
        // A theory class draws like a lesson, not like the quiet availability layer
        // `availability_segment` uses.
        const [event] = toGlobalScheduleCalendarEvents([
            makeTheorySessionEvent(),
        ]);
        assert.ok(event);

        assert.equal(event.type, 'student_theory_session');
        assert.equal(event.visualRole, 'event');
        assert.equal(event.subtitle, 'Znaki drogowe · Sala 2, ul. Prosta 5');
        assert.equal(event.tone, 'info');
    });

    it('links back to the course the class belongs to', () => {
        const [event] = toGlobalScheduleCalendarEvents([
            makeTheorySessionEvent({ sourceContextUuid: 'course-42' }),
        ]);
        assert.ok(event);

        const href = getGlobalCalendarEventHref(event);

        assert.match(href, /course-42/);
    });
});

describe('getGlobalScheduleCalendarEventDetails (student_theory_session)', () => {
    it('shows the school and course source alongside the class date and place', () => {
        const [event] = toGlobalScheduleCalendarEvents([
            makeTheorySessionEvent(),
        ]);
        assert.ok(event);

        const details = getGlobalScheduleCalendarEventDetails(event);

        assert.deepEqual(details, [
            { label: 'Szkoła', value: 'OSK Testowa' },
            { label: 'Rola', value: 'Kursant' },
            { label: 'Źródło', value: 'Kurs kat. B' },
            { label: 'Instruktor', value: 'Szkoła' },
        ]);
    });
});
