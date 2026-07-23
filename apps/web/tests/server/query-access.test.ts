import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { FORBIDDEN, isForbidden } from '@/server/query-access';

// L26-DS-04: brak uprawnienia nie jest pustym stanem. Sentinel musi być
// rozpoznawalny po kształcie, bo na granicy RSC traci tożsamość referencji.
describe('sentinel FORBIDDEN', () => {
    it('strażnik rozpoznaje sentinel po kształcie', () => {
        assert.equal(isForbidden(FORBIDDEN), true);
    });

    it('przeżywa serializację na granicy RSC', () => {
        const serialized: unknown = JSON.parse(JSON.stringify(FORBIDDEN));
        assert.equal(isForbidden(serialized), true);
    });

    it('nie łapie zwykłych wartości', () => {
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

    it('jest zamrożony — nie da się go po cichu zmutować', () => {
        assert.ok(Object.isFrozen(FORBIDDEN));
    });
});

describe('kontrakt query (strażnik źródła)', () => {
    const querySource = readFileSync('src/server/query.ts', 'utf8');

    it('queryOrForbidden mapuje wyłącznie 403 na sentinel', () => {
        assert.match(querySource, /forbiddenStatuses:\s*\[403\]/);
    });

    it('forbidden ma pierwszeństwo przed fallbackiem i null', () => {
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
