import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { describeSeatsLeft } from '@/lib/course-seats';

/**
 * L26-MKT-04: seats left, said in words. The load-bearing case is the null one:
 * a school that never stated a capacity must not read as a school with room,
 * and must not read as one without it either.
 */
describe('describeSeatsLeft', () => {
    it('says nothing when the school stated no capacity', () => {
        assert.equal(describeSeatsLeft(null), null);
    });

    it('names a full offer instead of showing a zero', () => {
        assert.equal(describeSeatsLeft(0), 'Brak wolnych miejsc');
    });

    it('singles out the last seat', () => {
        assert.equal(describeSeatsLeft(1), 'Zostało ostatnie miejsce');
    });

    it('uses the plural Polish takes for two to four', () => {
        assert.equal(describeSeatsLeft(3), 'Zostały 3 miejsca');
    });

    it('uses the genitive plural from five up', () => {
        assert.equal(describeSeatsLeft(8), 'Zostało 8 miejsc');
    });
});
