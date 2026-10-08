import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { getPracticeProgressSegments } from '@/app/(dashboard)/moje-kursy/lib/utils';

describe('getPracticeProgressSegments', () => {
    // With nothing reserved the used and used+reserved terms are equal, the case that must
    // not read as a finished course.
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

describe('one practice figure on Start, the course list and the course card', () => {
    it('counts used hours, which include a no-show and forfeited hours, not only the driven ones', () => {
        assert.equal(
            getPracticeProgressSegments({
                done: 10,
                required: 30,
                used: 12,
                reserved: 3,
            }).used,
            12,
        );
    });

    it('Start reads the same helper as the list and the card', () => {
        const start = readFileSync(
            'src/app/(dashboard)/strona-glowna/components/CourseBlock.tsx',
            'utf8',
        );
        assert.match(
            start,
            /getPracticeProgressSegments\(course\.progress\.practice\)/,
        );
        assert.doesNotMatch(start, /course\.progress\.practice\.done/);
    });
});
