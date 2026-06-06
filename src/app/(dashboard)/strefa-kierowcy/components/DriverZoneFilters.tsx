'use client';

import { useTransition } from 'react';

import { debounce, parseAsIndex, parseAsString, useQueryStates } from 'nuqs';

import {
    EntitySearchFilters,
    createFilterValueSetter,
} from '@/components/entity/filters';
import { SingleSelect } from '@/components/select';

import type { DriverZonePostFilterOptions } from '../lib/schemas';

interface DriverZoneFiltersProps {
    filterOptions: DriverZonePostFilterOptions;
}

export const DriverZoneFilters = ({
    filterOptions,
}: DriverZoneFiltersProps) => {
    const [pending, startTransition] = useTransition();
    const [{ szukaj, kategoria, tag, miasto }, setFilters] = useQueryStates(
        {
            szukaj: parseAsString.withDefault(''),
            kategoria: parseAsString.withDefault(''),
            tag: parseAsString.withDefault(''),
            miasto: parseAsString.withDefault(''),
            page: parseAsIndex.withDefault(0),
        },
        {
            shallow: false,
            startTransition,
            limitUrlUpdates: debounce(300),
        },
    );

    const setSearch = createFilterValueSetter(setFilters, 'szukaj');
    const setLicenseCategory = createFilterValueSetter(setFilters, 'kategoria');
    const setTag = createFilterValueSetter(setFilters, 'tag');
    const setCity = createFilterValueSetter(setFilters, 'miasto');

    return (
        <div aria-busy={pending}>
            <EntitySearchFilters
                searchId="driver-zone-search"
                searchLabel="Szukaj wpisów w Strefie kierowcy"
                searchPlaceholder="Szukaj po tytule, opisie, autorze, tagu lub mieście..."
                searchValue={szukaj}
                onSearchChange={setSearch}
                onSearchClear={() => setSearch(null)}
                inlineControlsClassName="flex-col items-stretch md:flex-row"
            >
                <SingleSelect
                    label="Kategoria prawa jazdy"
                    placeholder="Kategoria"
                    showLabel={false}
                    options={filterOptions.licenseCategories}
                    value={kategoria}
                    onValueChange={setLicenseCategory}
                    containerClassName="min-w-0 flex-1"
                    triggerClassName="min-w-0 overflow-hidden"
                />

                <SingleSelect
                    label="Tag"
                    placeholder="Tag"
                    showLabel={false}
                    options={filterOptions.tags}
                    value={tag}
                    onValueChange={setTag}
                    containerClassName="min-w-0 flex-1"
                    triggerClassName="min-w-0 overflow-hidden"
                />

                <SingleSelect
                    label="Miasto"
                    placeholder="Miasto"
                    showLabel={false}
                    options={filterOptions.cities}
                    value={miasto}
                    onValueChange={setCity}
                    containerClassName="min-w-0 flex-1"
                    triggerClassName="min-w-0 overflow-hidden"
                />
            </EntitySearchFilters>
        </div>
    );
};
