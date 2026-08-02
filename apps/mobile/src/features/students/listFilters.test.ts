import { buildStudentListPath } from './api';

/**
 * L26-MOB-C01: narrowing the roster is a question for the backend, not for the
 * page that happens to be loaded.
 *
 * The list is capped at a hundred rows, so filtering locally would search the
 * first hundred learners and quietly miss everybody after them. These tests are
 * about the request that goes out, which is where that decision lives.
 */

const SCHOOL = 'ee4a1f10-0000-4000-8000-000000000001';

describe('buildStudentListPath', () => {
    it('keeps the page limit when nothing is filtered', () => {
        const path = buildStudentListPath(SCHOOL);

        expect(path).toBe(
            `/api/v1/schools/memberships/${SCHOOL}/students/?limit=100`,
        );
    });

    it('sends the search phrase to the backend', () => {
        const path = buildStudentListPath(SCHOOL, { search: 'Kowalski' });

        expect(path).toContain('search=Kowalski');
        expect(path).toContain('limit=100');
    });

    it('trims the phrase, because a trailing space is not part of a name', () => {
        expect(buildStudentListPath(SCHOOL, { search: '  Anna  ' })).toContain(
            'search=Anna',
        );
    });

    it('omits an empty phrase instead of sending search=', () => {
        expect(buildStudentListPath(SCHOOL, { search: '   ' })).not.toContain(
            'search',
        );
    });

    it('sends the status the roster is narrowed to', () => {
        expect(buildStudentListPath(SCHOOL, { status: 'SUSPENDED' })).toContain(
            'status=SUSPENDED',
        );
    });

    it('omits the status when the roster shows everybody', () => {
        expect(
            buildStudentListPath(SCHOOL, { status: undefined }),
        ).not.toContain('status=');
    });

    it('combines both without losing the limit', () => {
        const path = buildStudentListPath(SCHOOL, {
            search: 'Anna',
            status: 'ACTIVE',
        });

        expect(path).toContain('limit=100');
        expect(path).toContain('search=Anna');
        expect(path).toContain('status=ACTIVE');
    });

    it('escapes a phrase that would otherwise break the query string', () => {
        const path = buildStudentListPath(SCHOOL, { search: 'a&b=c' });

        expect(path).toContain('search=a%26b%3Dc');
    });
});
