'use client';

import { useTransition } from 'react';

import { debounce, parseAsIndex, parseAsString, useQueryStates } from 'nuqs';

import {
    EntitySearchFilters,
    createFilterValueSetter,
} from '@/components/entity/filters';
import { SingleSelect } from '@/components/select';

import type {
    DriverZoneFilterOption,
    DriverZonePostFilterOptions,
    DriverZonePostKind,
} from '../lib/schemas';

interface DriverZoneFiltersProps {
    kind: DriverZonePostKind;
    filterOptions: DriverZonePostFilterOptions;
}

const driverZoneDefaultSortOptions: DriverZoneFilterOption[] = [
    { value: 'NEWEST', label: 'Najnowsze' },
    { value: 'FEATURED', label: 'Polecane' },
];

const driverZoneEducationalMaterialSortOptions: DriverZoneFilterOption[] = [
    ...driverZoneDefaultSortOptions,
    { value: 'HIGHEST_RATED', label: 'Najwyżej oceniane' },
];

const getDriverZoneSortOptions = (
    kind: DriverZonePostKind,
): DriverZoneFilterOption[] => {
    if (kind === 'EDUCATIONAL_MATERIAL') {
        return driverZoneEducationalMaterialSortOptions;
    }

    return driverZoneDefaultSortOptions;
};

export const DriverZoneFilters = ({
    kind,
    filterOptions,
}: DriverZoneFiltersProps) => {
    const [pending, startTransition] = useTransition();
    const [
        {
            szukaj,
            kategoria,
            tag,
            miasto,
            typPracy,
            trybPracy,
            doswiadczenie,
            wynagrodzenie,
            sortowanie,
        },
        setFilters,
    ] = useQueryStates(
        {
            szukaj: parseAsString.withDefault(''),
            kategoria: parseAsString.withDefault(''),
            tag: parseAsString.withDefault(''),
            miasto: parseAsString.withDefault(''),
            typPracy: parseAsString.withDefault(''),
            trybPracy: parseAsString.withDefault(''),
            doswiadczenie: parseAsString.withDefault(''),
            wynagrodzenie: parseAsString.withDefault(''),
            sortowanie: parseAsString.withDefault('NEWEST'),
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
    const setJobOfferType = createFilterValueSetter(setFilters, 'typPracy');
    const setJobWorkMode = createFilterValueSetter(setFilters, 'trybPracy');
    const setJobExperienceLevel = createFilterValueSetter(
        setFilters,
        'doswiadczenie',
    );
    const setJobSalaryRange = createFilterValueSetter(
        setFilters,
        'wynagrodzenie',
    );
    const setSort = createFilterValueSetter(setFilters, 'sortowanie');
    const sortOptions = getDriverZoneSortOptions(kind);
    const showJobOfferFilters = kind === 'JOB_OFFER';

    return (
        <div aria-busy={pending}>
            <EntitySearchFilters
                searchId="driver-zone-search"
                searchLabel="Szukaj wpisów w Strefie kierowcy"
                searchPlaceholder="Szukaj po tytule, opisie, autorze, tagu lub mieście..."
                searchValue={szukaj}
                onSearchChange={setSearch}
                onSearchClear={() => setSearch(null)}
                inlineControlsClassName="flex-col items-stretch md:flex-row md:flex-wrap"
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

                <SingleSelect
                    label="Sortowanie"
                    placeholder="Sortuj"
                    showLabel={false}
                    options={sortOptions}
                    value={sortowanie}
                    onValueChange={setSort}
                    showClearOption={false}
                    containerClassName="min-w-0 flex-1"
                    triggerClassName="min-w-0 overflow-hidden"
                />

                {showJobOfferFilters && (
                    <>
                        <SingleSelect
                            label="Typ pracy"
                            placeholder="Typ pracy"
                            showLabel={false}
                            options={filterOptions.jobOfferTypes}
                            value={typPracy}
                            onValueChange={setJobOfferType}
                            containerClassName="min-w-0 flex-1"
                            triggerClassName="min-w-0 overflow-hidden"
                        />

                        <SingleSelect
                            label="Tryb pracy"
                            placeholder="Tryb pracy"
                            showLabel={false}
                            options={filterOptions.jobWorkModes}
                            value={trybPracy}
                            onValueChange={setJobWorkMode}
                            containerClassName="min-w-0 flex-1"
                            triggerClassName="min-w-0 overflow-hidden"
                        />

                        <SingleSelect
                            label="Doświadczenie"
                            placeholder="Doświadczenie"
                            showLabel={false}
                            options={filterOptions.jobExperienceLevels}
                            value={doswiadczenie}
                            onValueChange={setJobExperienceLevel}
                            containerClassName="min-w-0 flex-1"
                            triggerClassName="min-w-0 overflow-hidden"
                        />

                        <SingleSelect
                            label="Wynagrodzenie"
                            placeholder="Wynagrodzenie"
                            showLabel={false}
                            options={filterOptions.jobSalaryRanges}
                            value={wynagrodzenie}
                            onValueChange={setJobSalaryRange}
                            containerClassName="min-w-0 flex-1"
                            triggerClassName="min-w-0 overflow-hidden"
                        />
                    </>
                )}
            </EntitySearchFilters>
        </div>
    );
};
