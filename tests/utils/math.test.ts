import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { clamp } from '@/utils/math';

describe('clamp', () => {
    it('returns the value unchanged when within range', () => {
        assert.equal(clamp(5, 0, 10), 5);
    });

    it('clamps to min when below range', () => {
        assert.equal(clamp(-3, 0, 10), 0);
    });

    it('clamps to max when above range', () => {
        assert.equal(clamp(42, 0, 10), 10);
    });

    it('returns the boundary values exactly', () => {
        assert.equal(clamp(0, 0, 10), 0);
        assert.equal(clamp(10, 0, 10), 10);
    });

    it('supports negative ranges', () => {
        assert.equal(clamp(-5, -10, -1), -5);
        assert.equal(clamp(-20, -10, -1), -10);
        assert.equal(clamp(0, -10, -1), -1);
    });
});
