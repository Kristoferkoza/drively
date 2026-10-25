import { LESSON_FILTERS, getLessonFilter } from './lessonFilters';

describe('LESSON_FILTERS', () => {
    it('opens on the outstanding queue, which is why the screen exists', () => {
        expect(LESSON_FILTERS[0].key).toBe('settlement');
    });

    it('asks the backend for its own settlement queue instead of rebuilding it', () => {
        // The backend decides which lessons are unfinished work; a local
        // definition would disagree with the settlements tab about what the
        // instructor still owes.
        expect(getLessonFilter('settlement').query).toEqual({
            scope: 'settlement',
        });
    });

    it('keeps a proposal out of the past and inside what is ahead', () => {
        const upcoming = getLessonFilter('upcoming').query;

        expect(upcoming.status).toContain('PROPOSED');
        expect(upcoming.scope).toBe('upcoming');
    });

    it('asks for history newest first and keeps the queues ahead in time order', () => {
        // Without `past` the backend lists oldest first, so the first page of a
        // year-long history showed lessons from its opening week.
        expect(getLessonFilter('completed').query.scope).toBe('past');
        expect(getLessonFilter('closed').query.scope).toBe('past');
        expect(getLessonFilter('settlement').query.scope).toBe('settlement');
        expect(getLessonFilter('upcoming').query.scope).toBe('upcoming');
    });

    it('names the order the cut-off list follows', () => {
        // The hint under a 50-row cap once told every filter to settle the
        // oldest, while history now shows the newest on top.
        expect(getLessonFilter('settlement').truncatedHint).toContain(
            'najstarsze',
        );
        expect(getLessonFilter('upcoming').truncatedHint).toContain(
            'Najbliższe',
        );
        expect(getLessonFilter('completed').truncatedHint).toContain(
            'Najnowsze',
        );
        expect(getLessonFilter('closed').truncatedHint).toContain('Najnowsze');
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
