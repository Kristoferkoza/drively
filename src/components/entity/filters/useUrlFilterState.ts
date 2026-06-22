'use client';

import type { TransitionStartFunction } from 'react';

import {
    debounce,
    parseAsString,
    useQueryState,
    type SetValues,
    type UseQueryStatesKeysMap,
    type Values,
} from 'nuqs';

interface UseUrlStringFilterOptions {
    key: string;
    defaultValue?: string;
    startTransition: TransitionStartFunction;
    debounceMs?: number;
}

type PaginatedQueryStates = UseQueryStatesKeysMap & {
    page: UseQueryStatesKeysMap['page'];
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

/**
 * Creates a string URL filter that always triggers a server refresh.
 */
export const useUrlStringFilter = ({
    key,
    defaultValue = '',
    startTransition,
    debounceMs,
}: UseUrlStringFilterOptions) => {
    const parser = parseAsString.withDefault(defaultValue);
    const options = parser.withOptions({
        shallow: false,
        startTransition,
        ...(debounceMs
            ? {
                  limitUrlUpdates: debounce(debounceMs),
              }
            : {}),
    });

    return useQueryState(key, options);
};

export const setFiltersWithPageReset = <KeyMap extends PaginatedQueryStates>(
    setFilters: SetValues<KeyMap>,
    patch: FilterPatch<KeyMap>,
) => {
    void setFilters({ ...patch, page: 0 } as FilterPatch<KeyMap>);
};

export const createClearFiltersHandler = <
    KeyMap extends PaginatedQueryStates,
>(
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
