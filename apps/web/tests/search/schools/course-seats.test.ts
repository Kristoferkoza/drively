import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { describeSeatsLeft } from '@/lib/course-seats';

/**
 * Seats left, said in words. A school that never stated a capacity reads
 * neither as a school with room nor as one without it.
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
