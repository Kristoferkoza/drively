import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { onlyItem } from '@/utils/only-item';

describe('onlyItem', () => {
    it('returns the element of a one-element list', () => {
        assert.equal(onlyItem(['B']), 'B');
    });

    it('returns nothing for an empty list or a real choice', () => {
        assert.equal(onlyItem([]), undefined);
        assert.equal(onlyItem(['A', 'B']), undefined);
    });
});
