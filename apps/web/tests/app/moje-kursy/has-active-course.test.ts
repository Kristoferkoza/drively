import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { MyCourse } from '@/app/(dashboard)/moje-kursy/lib/schemas';
import { hasActiveCourse } from '@/app/(dashboard)/moje-kursy/lib/utils';

const course = (status: MyCourse['status']): MyCourse =>
    ({ status }) as MyCourse;

describe('hasActiveCourse', () => {
    // QA-WEB-090: "Masz aktywny kurs" used to fire off `courses.length > 0`,
    // so an account whose only course was closed (completed or interrupted)
    // still heard it had an active one.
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
