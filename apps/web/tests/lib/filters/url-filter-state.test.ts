import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    createClearFiltersHandler,
    createFilterValueSetter,
    createNullableFilterSetter,
    setDateRangeFilter,
    setFilterValue,
    setFiltersWithPageReset,
} from '@/components/entity/filters/use-url-filter-state';

type Patch = Record<string, unknown>;

const makeMockSetFilters = () => {
    const calls: Patch[] = [];
    const setFilters = (patch: Patch) => {
        calls.push(patch);
    };

    return {
        setFilters: setFilters as unknown as Parameters<
            typeof setFiltersWithPageReset
        >[0],
        calls,
    };
};

describe('setFiltersWithPageReset', () => {
    it('adds strona: 0 to the provided patch', () => {
        const { setFilters, calls } = makeMockSetFilters();

        setFiltersWithPageReset(setFilters, { szukaj: 'Jan' });

        assert.deepEqual(calls[0], { szukaj: 'Jan', strona: 0 });
    });

    it('overwrites strona with 0 even when the patch contains a different one', () => {
        const { setFilters, calls } = makeMockSetFilters();

        setFiltersWithPageReset(setFilters, { strona: 5 });

        assert.equal(calls[0]?.['strona'], 0);
    });
});

describe('setFilterValue', () => {
    it('sets the filter value and resets pagination', () => {
        const { setFilters, calls } = makeMockSetFilters();

        setFilterValue(setFilters, 'status', 'aktywny');

        assert.deepEqual(calls[0], { status: 'aktywny', strona: 0 });
    });

    it('turns null into an empty string when emptyValue is not given', () => {
        const { setFilters, calls } = makeMockSetFilters();

        setFilterValue(setFilters, 'status', null);

        assert.deepEqual(calls[0], { status: '', strona: 0 });
    });

    it('uses a custom emptyValue when given', () => {
        const { setFilters, calls } = makeMockSetFilters();

        setFilterValue(setFilters, 'status', null, { emptyValue: null });

        assert.deepEqual(calls[0], { status: null, strona: 0 });
    });
});

describe('createClearFiltersHandler', () => {
    it('returns a function that resets the filters with strona: 0', () => {
        const { setFilters, calls } = makeMockSetFilters();

        const clearFilters = createClearFiltersHandler(setFilters, {
            szukaj: '',
            status: '',
        });

        clearFilters();

        assert.deepEqual(calls[0], { szukaj: '', status: '', strona: 0 });
    });
});

describe('createFilterValueSetter', () => {
    it('returns a setter for a specific key', () => {
        const { setFilters, calls } = makeMockSetFilters();

        const setStatus = createFilterValueSetter(setFilters, 'status');
        setStatus('aktywny');

        assert.deepEqual(calls[0], { status: 'aktywny', strona: 0 });
    });
});

describe('createNullableFilterSetter', () => {
    it('sets null as the filter value', () => {
        const { setFilters, calls } = makeMockSetFilters();

        const setStatus = createNullableFilterSetter(setFilters, 'status');
        setStatus(null);

        assert.deepEqual(calls[0], { status: null, strona: 0 });
    });
});

describe('setDateRangeFilter', () => {
    it('sets the date range and resets pagination', () => {
        const { setFilters, calls } = makeMockSetFilters();

        setDateRangeFilter(setFilters, 'dataOd', 'dataDo', {
            from: '2026-01-01',
            to: '2026-01-31',
        });

        assert.deepEqual(calls[0], {
            dataOd: '2026-01-01',
            dataDo: '2026-01-31',
            strona: 0,
        });
    });

    it('turns missing dates into an empty string', () => {
        const { setFilters, calls } = makeMockSetFilters();

        setDateRangeFilter(setFilters, 'dataOd', 'dataDo', {});

        assert.deepEqual(calls[0], { dataOd: '', dataDo: '', strona: 0 });
    });
});
