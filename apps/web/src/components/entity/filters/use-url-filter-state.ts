'use client';

import { type SetValues, type UseQueryStatesKeysMap, type Values } from 'nuqs';

import { scrollResultsToTop } from '@/lib/scroll-results';

type PaginatedQueryStates = UseQueryStatesKeysMap & {
    strona: UseQueryStatesKeysMap['strona'];
};
type FilterPatch<KeyMap extends UseQueryStatesKeysMap> = Partial<{
    [Key in keyof Values<KeyMap>]: Values<KeyMap>[Key] | null;
}>;

interface FilterValueOptions {
    emptyValue?: string | null;
}

interface DateRangeValue {
    from?: string;
    to?: string;
}

export const setFiltersWithPageReset = <KeyMap extends PaginatedQueryStates>(
    setFilters: SetValues<KeyMap>,
    patch: FilterPatch<KeyMap>,
) => {
    void setFilters({ ...patch, strona: 0 });
    // Going back to page one and staying scrolled past the end of the old
    // results is the same defect as paging while scrolled down.
    scrollResultsToTop();
};

export const createClearFiltersHandler = <KeyMap extends PaginatedQueryStates>(
    setFilters: SetValues<KeyMap>,
    patch: FilterPatch<KeyMap>,
) => {
    return () => {
        setFiltersWithPageReset(setFilters, patch);
    };
};

export const setFilterValue = <
    KeyMap extends PaginatedQueryStates,
    Key extends keyof Values<KeyMap> & string,
>(
    setFilters: SetValues<KeyMap>,
    key: Key,
    value: string | null,
    { emptyValue = '' }: FilterValueOptions = {},
) => {
    const patch = Object.fromEntries([
        [key, value || emptyValue],
    ]) as FilterPatch<KeyMap>;

    setFiltersWithPageReset(setFilters, patch);
};

export const setNullableFilter = <
    KeyMap extends PaginatedQueryStates,
    Key extends keyof Values<KeyMap> & string,
>(
    setFilters: SetValues<KeyMap>,
    key: Key,
    value: string | null,
) => {
    setFilterValue(setFilters, key, value, { emptyValue: null });
};

export const setDateRangeFilter = <
    KeyMap extends PaginatedQueryStates,
    FromKey extends keyof Values<KeyMap> & string,
    ToKey extends keyof Values<KeyMap> & string,
>(
    setFilters: SetValues<KeyMap>,
    fromKey: FromKey,
    toKey: ToKey,
    value: DateRangeValue,
) => {
    const patch = Object.fromEntries([
        [fromKey, value.from ?? ''],
        [toKey, value.to ?? ''],
    ]) as FilterPatch<KeyMap>;

    setFiltersWithPageReset(setFilters, patch);
};

export const createFilterValueSetter = <
    KeyMap extends PaginatedQueryStates,
    Key extends keyof Values<KeyMap> & string,
>(
    setFilters: SetValues<KeyMap>,
    key: Key,
    options?: FilterValueOptions,
) => {
    return (value: string | null) => {
        setFilterValue(setFilters, key, value, options);
    };
};

export const createNullableFilterSetter = <
    KeyMap extends PaginatedQueryStates,
    Key extends keyof Values<KeyMap> & string,
>(
    setFilters: SetValues<KeyMap>,
    key: Key,
) => {
    return (value: string | null) => {
        setNullableFilter(setFilters, key, value);
    };
};
