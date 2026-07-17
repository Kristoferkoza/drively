import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    createStringFilterSetter,
    type SetSchoolSearchQueryState,
} from '@/app/(dashboard)/wyszukiwarka/szkoly/lib/school-search-query-state';

type Patch = Record<string, unknown>;

const makeMockSetFilters = () => {
    const calls: Patch[] = [];
    const setFilters = (patch: Patch) => {
        calls.push(patch);
    };

    return {
        setFilters: setFilters as unknown as SetSchoolSearchQueryState,
        calls,
    };
};

// `createStringFilterSetter(setFilters, 'miasto')` is exactly what
// `actions.setCity` (useSchoolSearchFilters.ts) wires to the map city
// picker's onSelectCity/onClear callbacks.
describe('miasto filter setter (map city picker)', () => {
    it('selecting a city on the map sets miasto and resets pagination', () => {
        const { setFilters, calls } = makeMockSetFilters();
        const setCity = createStringFilterSetter(setFilters, 'miasto');

        setCity('Warszawa');

        assert.deepEqual(calls[0], { miasto: 'Warszawa', strona: 0 });
    });

    it('clearing the map selection only touches miasto, not other filters', () => {
        const { setFilters, calls } = makeMockSetFilters();
        const setCity = createStringFilterSetter(setFilters, 'miasto');

        setCity(null);

        assert.deepEqual(Object.keys(calls[0]), ['miasto', 'strona']);
        assert.equal(calls[0]['miasto'], null);
    });

    it('switching between two seeded cities updates miasto to the newly selected one', () => {
        const { setFilters, calls } = makeMockSetFilters();
        const setCity = createStringFilterSetter(setFilters, 'miasto');

        setCity('Warszawa');
        setCity('Toruń');

        assert.deepEqual(calls[0], { miasto: 'Warszawa', strona: 0 });
        assert.deepEqual(calls[1], { miasto: 'Toruń', strona: 0 });
    });
});
