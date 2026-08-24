import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getPracticeProgressSegments } from '@/app/(dashboard)/moje-kursy/lib/utils';

describe('getPracticeProgressSegments', () => {
    // QA-WEB-021: at practice_done = 1.5 with nothing reserved, the used and
    // used+reserved terms collapse to the same number, which is exactly the
    // case that used to read as "1,5 out of 1,5", i.e. course finished.
    it('collapses used and used+reserved to the same value when nothing is reserved', () => {
        const segments = getPracticeProgressSegments({
            done: 1.5,
            required: 30,
            used: 1.5,
            reserved: 0,
        });

        assert.equal(segments.used, 1.5);
        assert.equal(segments.usedWithReserved, 1.5);
        assert.equal(segments.usedPercent, 5);
        assert.equal(segments.reservedSegmentPercent, 0);
    });

    it('separates used from used+reserved once hours are scheduled', () => {
        const segments = getPracticeProgressSegments({
            done: 1.5,
            required: 30,
            used: 1.5,
            reserved: 1.5,
        });

        assert.equal(segments.used, 1.5);
        assert.equal(segments.reserved, 1.5);
        assert.equal(segments.usedWithReserved, 3);
        assert.equal(segments.usedPercent, 5);
        assert.equal(segments.reservedSegmentPercent, 5);
    });

    it('falls back to done/0 when an older backend omits used and reserved', () => {
        const segments = getPracticeProgressSegments({
            done: 3,
            required: 30,
        });

        assert.equal(segments.used, 3);
        assert.equal(segments.reserved, 0);
        assert.equal(segments.usedWithReserved, 3);
        assert.equal(segments.usedPercent, 10);
        assert.equal(segments.reservedSegmentPercent, 0);
    });

    it('clamps the reserved segment instead of overflowing past 100%', () => {
        const segments = getPracticeProgressSegments({
            done: 28,
            required: 30,
            used: 28,
            reserved: 6,
        });

        assert.equal(segments.usedWithReserved, 34);
        assert.equal(segments.usedPercent, 93);
        assert.equal(segments.reservedSegmentPercent, 7);
    });
});
