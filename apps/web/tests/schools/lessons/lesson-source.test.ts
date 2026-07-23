import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    buildCourseEnrollmentLessonSourceKey,
    buildDrivingHourBalanceLessonSourceKey,
    parseLessonSourceKey,
} from '@/app/(dashboard)/szkoly/[slug]/lekcje/lib/lesson-source';

describe('lesson source keys', () => {
    it('builds and parses course enrollment sources', () => {
        const key = buildCourseEnrollmentLessonSourceKey('course-uuid');

        assert.equal(key, 'course:course-uuid');
        assert.deepEqual(parseLessonSourceKey(key), {
            type: 'course',
            uuid: 'course-uuid',
        });
    });

    it('builds and parses driving hour balance sources', () => {
        const key = buildDrivingHourBalanceLessonSourceKey('balance-uuid');

        assert.equal(key, 'balance:balance-uuid');
        assert.deepEqual(parseLessonSourceKey(key), {
            type: 'balance',
            uuid: 'balance-uuid',
        });
    });

    it('rejects unsupported source keys', () => {
        assert.equal(parseLessonSourceKey('other:value'), null);
        assert.equal(parseLessonSourceKey('course:'), null);
    });
});
