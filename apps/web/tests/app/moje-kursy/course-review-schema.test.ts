import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { createMyCourseReviewSchema } from '@/app/(dashboard)/moje-kursy/lib/schemas';

describe('createMyCourseReviewSchema. QA-DESIGN-033: no rating is not a valid submission', () => {
    it('rejects the unselected default so the form cannot publish without a conscious choice', () => {
        const result = createMyCourseReviewSchema.safeParse({
            rating: '',
            comment: '',
        });
        assert.equal(result.success, false);
        assert.equal(
            result.error?.issues[0]?.message,
            'Wybierz ocenę od 1 do 5.',
        );
    });

    it('rejects a rating outside 1-5', () => {
        const result = createMyCourseReviewSchema.safeParse({
            rating: '6',
            comment: '',
        });
        assert.equal(result.success, false);
    });

    it('accepts an explicitly chosen rating and transforms it to a number', () => {
        const result = createMyCourseReviewSchema.safeParse({
            rating: '4',
            comment: 'Bardzo dobry kurs.',
        });
        assert.equal(result.success, true);
        assert.equal(result.data?.rating, 4);
    });
});
