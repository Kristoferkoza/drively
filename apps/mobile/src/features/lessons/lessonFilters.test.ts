import { LESSON_FILTERS, getLessonFilter } from './lessonFilters';

describe('LESSON_FILTERS', () => {
    it('opens on the outstanding queue, which is why the screen exists', () => {
        expect(LESSON_FILTERS[0].key).toBe('settlement');
    });

    it('asks the backend the same pair the panel uses for outstanding lessons', () => {
        // A lesson that already happened but is still SCHEDULED is unfinished
        // work. Any other definition here would disagree with the settlements
        // tab about what the instructor still owes.
        expect(getLessonFilter('settlement').query).toEqual({
            status: ['SCHEDULED'],
            scope: 'past',
        });
    });

    it('keeps a proposal out of the past and inside what is ahead', () => {
        const upcoming = getLessonFilter('upcoming').query;

        expect(upcoming.status).toContain('PROPOSED');
        expect(upcoming.scope).toBe('upcoming');
    });

    it('covers every backend status across the filters exactly once', () => {
        // A status nobody asks for is a lesson the instructor cannot find; a
        // status in two filters is a lesson counted twice.
        const asked = LESSON_FILTERS.flatMap(
            (option) => option.query.status ?? [],
        );

        expect([...asked].sort()).toEqual([
            'CANCELLED',
            'COMPLETED',
            'EXPIRED',
            'NO_SHOW',
            'PROPOSED',
            'SCHEDULED',
            'SCHEDULED',
        ]);
    });

    it('falls back to the outstanding queue for a key it does not know', () => {
        expect(getLessonFilter('nonsense' as never).key).toBe('settlement');
    });

    it('gives every filter something to say when it is empty', () => {
        for (const option of LESSON_FILTERS) {
            expect(option.emptyTitle).not.toBe('');
            expect(option.emptyDescription).not.toBe('');
        }
    });
});
