import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { safeGet } from '@/utils/safe-get';

describe('safeGet', () => {
    const obj = { a: 1, b: 'two', c: null as string | null };

    it('returns the value for an own property', () => {
        assert.equal(safeGet(obj, 'a'), 1);
        assert.equal(safeGet(obj, 'b'), 'two');
    });

    it('returns the stored value even when it is null', () => {
        assert.equal(safeGet(obj, 'c'), null);
    });

    it('returns null when the key is null or undefined', () => {
        assert.equal(safeGet(obj, null), null);
        assert.equal(safeGet(obj, undefined), null);
    });

    it('returns the first element of an array, at index 0', () => {
        const labels = ['Dane', 'Zgody'];

        assert.equal(safeGet(labels, 0), 'Dane');
        assert.equal(safeGet(labels, 1), 'Zgody');
    });

    it('returns the value stored under the empty-string key', () => {
        assert.equal(safeGet({ '': 'blank' }, ''), 'blank');
    });

    it('returns null for an index past the end', () => {
        assert.equal(safeGet(['Dane'], 5), null);
    });

    it('returns null for inherited (non-own) properties', () => {
        // toString exists on the prototype, not as an own property.
        assert.equal(
            safeGet(obj as unknown as Record<string, unknown>, 'toString'),
            null,
        );
    });
});
