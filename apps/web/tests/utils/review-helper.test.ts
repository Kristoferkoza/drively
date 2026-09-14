import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { formatReviewsCount } from '@/utils/review-helper';

describe('formatReviewsCount', () => {
    it('returns the empty-state label for zero', () => {
        assert.equal(formatReviewsCount(0), 'Brak opinii');
    });

    it('uses the singular "opinia" only for one', () => {
        assert.equal(formatReviewsCount(1), '1 opinia');
    });

    it('uses the paucal "opinie" for 2-4 (except the teens)', () => {
        assert.equal(formatReviewsCount(2), '2 opinie');
        assert.equal(formatReviewsCount(3), '3 opinie');
        assert.equal(formatReviewsCount(4), '4 opinie');
        assert.equal(formatReviewsCount(22), '22 opinie');
        assert.equal(formatReviewsCount(24), '24 opinie');
    });

    it('uses the genitive "opinii" for 5+, zero-teens and 12-14', () => {
        assert.equal(formatReviewsCount(5), '5 opinii');
        assert.equal(formatReviewsCount(11), '11 opinii');
        assert.equal(formatReviewsCount(12), '12 opinii');
        assert.equal(formatReviewsCount(13), '13 opinii');
        assert.equal(formatReviewsCount(14), '14 opinii');
        assert.equal(formatReviewsCount(25), '25 opinii');
    });
});
