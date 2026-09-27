import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { MyCourse } from '@/app/(dashboard)/moje-kursy/lib/schemas';
import { hasActiveCourse } from '@/app/(dashboard)/moje-kursy/lib/utils';

const course = (status: MyCourse['status']): MyCourse =>
    ({ status }) as MyCourse;

describe('hasActiveCourse', () => {
    // "Masz aktywny kurs" needs an open course: an account whose only course was closed
    // (completed or interrupted) has none.
    it('is false for an account without any course', () => {
        assert.equal(hasActiveCourse([]), false);
    });

    it('is false when every course is closed', () => {
        assert.equal(
            hasActiveCourse([course('INACTIVE'), course('INACTIVE')]),
            false,
        );
    });

    it('is false when the only course is suspended', () => {
        assert.equal(hasActiveCourse([course('SUSPENDED')]), false);
    });

    it('is true when at least one course is active', () => {
        assert.equal(
            hasActiveCourse([course('INACTIVE'), course('ACTIVE')]),
            true,
        );
    });
});
