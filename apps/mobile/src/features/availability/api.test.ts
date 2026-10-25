import { mockFetchJson } from '@/test';

import { previewExceptionRemoval, type AvailabilityException } from './api';

const entry = (
    uuid: string,
    overrides: Partial<AvailabilityException> = {},
): AvailabilityException => ({
    uuid,
    date: '2026-11-03',
    from: '08:00',
    to: '16:00',
    isAvailable: false,
    note: '',
    ...overrides,
});

describe('previewExceptionRemoval', () => {
    it('asks about the list without the removed entry, past entries kept', async () => {
        // The endpoint judges a whole replacement list: a past entry left out
        // would read as removed too.
        const fetch = mockFetchJson({
            hasLessonConflicts: false,
            conflictingLessonsCount: 0,
            conflictingLessons: [],
            extraAvailabilityOverlaps: [],
        });

        await previewExceptionRemoval(
            'school-1',
            [
                entry('past', { date: '2026-09-01', note: 'Urlop' }),
                entry('removed'),
            ],
            'removed',
        );

        const [url, init] = fetch.mock.calls[0] ?? [];
        expect(String(url)).toContain(
            '/api/v1/schools/memberships/school-1/availability/me/preview/',
        );
        expect(init?.method).toBe('POST');
        expect(JSON.parse(init?.body as string)).toEqual({
            dateExceptions: [
                {
                    date: '2026-09-01',
                    from: '08:00',
                    to: '16:00',
                    isAvailable: false,
                    note: 'Urlop',
                },
            ],
        });
    });
});
