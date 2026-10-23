'use client';

import { useTransition } from 'react';

import { debounce, useQueryStates } from 'nuqs';

import {
    EntitySearchFilters,
    createFilterValueSetter,
    setFiltersWithPageReset,
} from '@/components/entity/filters';

import type {
    DriverZonePostFilterOptions,
    DriverZonePostKind,
} from '../lib/schemas';
import { DriverZoneInlineFilters } from './filters/DriverZoneInlineFilters';
import { DriverZoneSheetFilters } from './filters/DriverZoneSheetFilters';
import {
    getActiveSheetFiltersCount,
    getSheetFiltersClearPatch,
} from './filters/helpers';
import { getDriverZoneFilterVisibility } from './filters/options';
import { driverZoneQueryParsers } from './filters/query-state';
import type { DriverZoneFilterValues } from './filters/types';

interface DriverZoneFiltersProps {
    kind: DriverZonePostKind;
    filterOptions: DriverZonePostFilterOptions;
}

export const DriverZoneFilters = ({
    kind,
    filterOptions,
}: DriverZoneFiltersProps) => {
    const [pending, startTransition] = useTransition();
    const [queryValues, setFilters] = useQueryStates(driverZoneQueryParsers, {
        shallow: false,
        startTransition,
        limitUrlUpdates: debounce(300),
    });

    const { szukaj, strona: _page, ...values } = queryValues;

    const setSearch = createFilterValueSetter(setFilters, 'szukaj');
    const setFilter = (key: keyof DriverZoneFilterValues) =>
        createFilterValueSetter(setFilters, key);
    const visibility = getDriverZoneFilterVisibility(kind);

    const clearSheetFilters = () => {
        setFiltersWithPageReset(setFilters, getSheetFiltersClearPatch(kind));
    };

    return (
        <div aria-busy={pending}>
            <EntitySearchFilters
                searchId="driver-zone-search"
                searchLabel="Szukaj wpisów w Strefie kierowcy"
                searchPlaceholder="Szukaj po tytule, opisie, autorze, tagu lub mieście..."
                searchValue={szukaj}
                onSearchChange={setSearch}
                onSearchClear={() => setSearch(null)}
                activeFiltersCount={getActiveSheetFiltersCount(values, kind)}
                onClearSheetFilters={clearSheetFilters}
                sheetFilters={
                    <DriverZoneSheetFilters
                        kind={kind}
                        filterOptions={filterOptions}
                        values={values}
                        setFilter={setFilter}
                    />
                }
            >
                <DriverZoneInlineFilters
                    filterOptions={filterOptions}
                    values={values}
                    setFilter={setFilter}
                    visibility={visibility}
                />
            </EntitySearchFilters>
        </div>
    );
};
