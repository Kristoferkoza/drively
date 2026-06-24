import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    createClearFiltersHandler,
    createFilterValueSetter,
    createNullableFilterSetter,
    setDateRangeFilter,
    setFilterValue,
    setFiltersWithPageReset,
} from '@/components/entity/filters/useUrlFilterState';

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
    it('dodaje page: 0 do przekazanego patcha', () => {
        const { setFilters, calls } = makeMockSetFilters();

        setFiltersWithPageReset(setFilters, { szukaj: 'Jan' } as Patch);

        assert.deepEqual(calls[0], { szukaj: 'Jan', page: 0 });
    });

    it('nadpisuje page: 0 nawet gdy patch zawiera inną stronę', () => {
        const { setFilters, calls } = makeMockSetFilters();

        setFiltersWithPageReset(setFilters, { page: 5 } as Patch);

        assert.equal((calls[0] as Patch)['page'], 0);
    });
});

describe('setFilterValue', () => {
    it('ustawia wartość filtra i resetuje paginację', () => {
        const { setFilters, calls } = makeMockSetFilters();

        setFilterValue(setFilters, 'status', 'aktywny');

        assert.deepEqual(calls[0], { status: 'aktywny', page: 0 });
    });

    it('zamienia null na pusty string gdy brak emptyValue', () => {
        const { setFilters, calls } = makeMockSetFilters();

        setFilterValue(setFilters, 'status', null);

        assert.deepEqual(calls[0], { status: '', page: 0 });
    });

    it('używa niestandardowej emptyValue gdy podana', () => {
        const { setFilters, calls } = makeMockSetFilters();

        setFilterValue(setFilters, 'status', null, { emptyValue: null });

        assert.deepEqual(calls[0], { status: null, page: 0 });
    });
});

describe('createClearFiltersHandler', () => {
    it('zwraca funkcję która resetuje filtry z page: 0', () => {
        const { setFilters, calls } = makeMockSetFilters();

        const clearFilters = createClearFiltersHandler(setFilters, {
            szukaj: '',
            status: '',
        } as Patch);

        clearFilters();

        assert.deepEqual(calls[0], { szukaj: '', status: '', page: 0 });
    });
});

describe('createFilterValueSetter', () => {
    it('zwraca setter dla konkretnego klucza', () => {
        const { setFilters, calls } = makeMockSetFilters();

        const setStatus = createFilterValueSetter(setFilters, 'status');
        setStatus('aktywny');

        assert.deepEqual(calls[0], { status: 'aktywny', page: 0 });
    });
});

describe('createNullableFilterSetter', () => {
    it('ustawia null jako wartość filtra', () => {
        const { setFilters, calls } = makeMockSetFilters();

        const setStatus = createNullableFilterSetter(setFilters, 'status');
        setStatus(null);

        assert.deepEqual(calls[0], { status: null, page: 0 });
    });
});

describe('setDateRangeFilter', () => {
    it('ustawia zakres dat i resetuje paginację', () => {
        const { setFilters, calls } = makeMockSetFilters();

        setDateRangeFilter(setFilters, 'dataOd', 'dataDo', {
            from: '2026-01-01',
            to: '2026-01-31',
        });

        assert.deepEqual(calls[0], {
            dataOd: '2026-01-01',
            dataDo: '2026-01-31',
            page: 0,
        });
    });

    it('zamienia brakujące daty na pusty string', () => {
        const { setFilters, calls } = makeMockSetFilters();

        setDateRangeFilter(setFilters, 'dataOd', 'dataDo', {});

        assert.deepEqual(calls[0], { dataOd: '', dataDo: '', page: 0 });
    });
});
