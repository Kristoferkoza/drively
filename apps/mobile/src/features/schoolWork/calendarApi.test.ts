import { saveTokens } from '@/lib/auth/storage';
import { mockFetchJson, parseFixture } from '@/test';

import { calendarEventSchema, fetchSchoolCalendarRange } from './calendarApi';

const RAW_EVENT = {
    type: 'lesson',
    uuid: 'l-1',
    date: '2026-01-05',
    startsAt: '2026-01-05T09:00:00Z',
    endsAt: '2026-01-05T10:30:00Z',
    startTime: '10:00',
    endTime: '11:30',
    durationMinutes: 90,
    title: 'Jan Kowalski',
    subtitle: 'Kurs · Toyota Yaris',
    status: 'scheduled',
    statusLabel: 'Zaplanowana',
    tone: 'primary',
    note: '',
    isBlocking: false,
    instructorName: 'Anna Nowak',
};

describe('calendarEventSchema', () => {
    it('keeps the agenda fields and strips the rest of the event', () => {
        const parsed = parseFixture(calendarEventSchema, RAW_EVENT);

        expect(parsed.title).toBe('Jan Kowalski');
        expect(parsed.tone).toBe('primary');
        // The backend's own state, kept because it is the only field that
        // separates a drive that will happen from one that was called off:
        // the week agenda counts and marks by it.
        expect(parsed.status).toBe('scheduled');
        expect(parsed.durationMinutes).toBe(90);
        // Fields the agenda does not render are dropped.
        expect('startsAt' in parsed).toBe(false);
        expect('isBlocking' in parsed).toBe(false);
    });
});

describe('fetchSchoolCalendarRange', () => {
    it('requests the range with dateFrom/dateTo and validates events', async () => {
        await saveTokens('access-1', 'refresh-1');
        const fetchMock = mockFetchJson({
            events: [RAW_EVENT],
            instructors: [],
            legend: [],
        });

        const result = await fetchSchoolCalendarRange(
            'school-1',
            '2026-01-05',
            '2026-01-11',
        );

        const url = fetchMock.mock.calls[0]?.[0] as string;
        expect(url).toContain(
            '/api/v1/schools/memberships/school-1/calendar/range/',
        );
        expect(url).toContain('dateFrom=2026-01-05');
        expect(url).toContain('dateTo=2026-01-11');
        expect(result.events).toHaveLength(1);
    });
});
