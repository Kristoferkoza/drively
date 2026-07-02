import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { parseCsvUnique, splitCsv, uniq } from '@/utils/csv';

describe('splitCsv', () => {
    it('splits on commas, trims and drops empty segments', () => {
        assert.deepEqual(splitCsv('a, b ,,c'), ['a', 'b', 'c']);
    });

    it('returns an empty array for an empty or comma-only string', () => {
        assert.deepEqual(splitCsv(''), []);
        assert.deepEqual(splitCsv(' , , '), []);
    });
});

describe('uniq', () => {
    it('removes duplicates while preserving first-seen order', () => {
        assert.deepEqual(uniq([1, 1, 2, 3, 2]), [1, 2, 3]);
        assert.deepEqual(uniq(['a', 'a', 'b']), ['a', 'b']);
    });
});

describe('parseCsvUnique', () => {
    it('splits, trims, drops empties and de-duplicates', () => {
        assert.deepEqual(parseCsvUnique('a, a , b,,c , b'), ['a', 'b', 'c']);
    });
});
