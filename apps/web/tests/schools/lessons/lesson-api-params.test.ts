import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { buildLessonParams } from '@/app/(dashboard)/szkoly/[slug]/lib/lesson-api-params';

describe('buildLessonParams', () => {
    it('sends the English names the backend reads, not the Polish URL ones', () => {
        // This function used to invert the boundary: it took English params and
        // renamed them back to szukaj/termin/kategoria on the wire, which is the
        // only reason apps/backend ever accepted Polish aliases here.
        assert.deepEqual(
            buildLessonParams({
                status: 'SCHEDULED',
                scope: 'upcoming',
                search: 'anna',
                term: 'future',
                category: 'B',
                limit: 10,
                offset: 0,
            }),
            {
                status: 'SCHEDULED',
                scope: 'upcoming',
                search: 'anna',
                term: 'future',
                category: 'B',
                enrollmentUuid: undefined,
                drivingHourBalanceUuid: undefined,
                vehicleUuid: undefined,
                instructorUuid: undefined,
                branch: undefined,
                limit: 10,
                offset: 0,
            },
        );
    });

    it('forwards the branch filter under the name the backend reads', () => {
        // The branch screen narrows this list; a dropped or renamed key would answer with the
        // whole school, which looks like data rather than like a bug.
        assert.equal(buildLessonParams({ branch: 'a4b1' }).branch, 'a4b1');
    });

    it('forwards the vehicle filter under the name the backend reads', () => {
        // The vehicle deactivation dialog asks for the lessons on one vehicle; a dropped or
        // renamed key would silently answer with the whole school's lessons.
        assert.equal(
            buildLessonParams({ vehicleUuid: 'a4b1' }).vehicleUuid,
            'a4b1',
        );
    });

    it('forwards the instructor filter under the name the backend reads', () => {
        // A renamed key would answer with every instructor's lessons under a filter that says one.
        assert.equal(
            buildLessonParams({ instructorUuid: 'a4b1' }).instructorUuid,
            'a4b1',
        );
    });

    it('forwards no Polish key to the API', () => {
        // A Polish key here reads as None on the backend, so the list silently
        // stops filtering instead of failing. Nothing else catches it: the API
        // params are an untyped record, and no test drives real HTTP.
        const params = buildLessonParams({
            search: 'a',
            term: 'b',
            category: 'C',
        });

        for (const polish of ['szukaj', 'termin', 'kategoria']) {
            assert.ok(
                !(polish in params),
                `"${polish}" must not reach the API`,
            );
        }
    });
});
