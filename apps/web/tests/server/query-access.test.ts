import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { FORBIDDEN, isForbidden } from '@/server/query-access';

// A missing permission is not an empty state. The sentinel is recognised by its shape,
// because it loses its reference identity at the RSC boundary.
describe('the FORBIDDEN sentinel', () => {
    it('the guard recognises the sentinel by its shape', () => {
        assert.equal(isForbidden(FORBIDDEN), true);
    });

    it('survives serialisation across the RSC boundary', () => {
        const serialized: unknown = JSON.parse(JSON.stringify(FORBIDDEN));
        assert.equal(isForbidden(serialized), true);
    });

    it('does not catch ordinary values', () => {
        for (const value of [
            null,
            undefined,
            {},
            [],
            0,
            'forbidden',
            { forbidden: false },
            { items: [] },
        ]) {
            assert.equal(isForbidden(value), false);
        }
    });

    it('is frozen, so it cannot be mutated quietly', () => {
        assert.ok(Object.isFrozen(FORBIDDEN));
    });
});

describe('the query contract (a guard on the source)', () => {
    const querySource = readFileSync('src/server/query.ts', 'utf8');

    it('queryOrForbidden maps only a 403 onto the sentinel', () => {
        assert.match(querySource, /forbiddenStatuses:\s*\[403\]/);
    });

    it('forbidden takes precedence over the fallback and over null', () => {
        const forbiddenCheck = querySource.indexOf(
            'forbiddenStatuses, response.status',
        );
        const fallbackCheck = querySource.indexOf(
            'fallbackStatuses, response.status',
        );
        assert.ok(forbiddenCheck > -1 && fallbackCheck > -1);
        assert.ok(forbiddenCheck < fallbackCheck);
    });
});
