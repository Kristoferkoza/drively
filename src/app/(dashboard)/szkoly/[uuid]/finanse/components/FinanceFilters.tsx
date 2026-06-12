'use client';

import type { TransitionStartFunction } from 'react';

import { debounce, parseAsIndex, parseAsString, useQueryStates } from 'nuqs';

import { DatePicker } from '@/components/date-picker';
import {
    EntitySearchFilters,
    FilterSheetField,
    createFilterValueSetter,
    setDateRangeFilter,
    setFiltersWithPageReset,
} from '@/components/entity/filters';
import { SingleSelect } from '@/components/select';

import {
    getLicenseCategoryCodeOptions,
    type LicenseCategory,
} from '@/lib/category';

import { financeStatusOptions } from '../lib/constants';

interface FinanceFiltersProps {
    startTransition: TransitionStartFunction;
    categories: LicenseCategory[];
}

export const FinanceFilters = ({
    startTransition,
    categories,
}: FinanceFiltersProps) => {
    const categoryOptions = getLicenseCategoryCodeOptions(categories);
    const [filters, setFilters] = useQueryStates(
        {
            szukaj: parseAsString.withDefault(''),
            kategoria: parseAsString.withDefault(''),
            status: parseAsString.withDefault(''),
            od: parseAsString.withDefault(''),
            do: parseAsString.withDefault(''),
            page: parseAsIndex.withDefault(0),
        },
        {
            shallow: false,
            limitUrlUpdates: debounce(200),
            startTransition,
        },
    );

    const setSearch = createFilterValueSetter(setFilters, 'szukaj');
    const setCategory = createFilterValueSetter(setFilters, 'kategoria');
    const setStatus = createFilterValueSetter(setFilters, 'status');
    const setDateRange = (value: { from?: string; to?: string }) => {
        setDateRangeFilter(setFilters, 'od', 'do', value);
    };

    const activeFiltersCount = [filters.status, filters.od, filters.do].filter(
        Boolean,
    ).length;

    const clearSheetFilters = () => {
        setFiltersWithPageReset(setFilters, {
            status: '',
            od: '',
            do: '',
        });
    };

    return (
        <EntitySearchFilters
            searchId="finance-search"
            searchLabel="Szukaj kursanta lub kursu"
            searchPlaceholder="Szukaj kursanta, maila lub kursu..."
            searchValue={filters.szukaj}
            onSearchChange={setSearch}
            onSearchClear={() => setSearch(null)}
            activeFiltersCount={activeFiltersCount}
            onClearSheetFilters={clearSheetFilters}
            inlineControlsClassName="flex-col items-stretch sm:flex-row sm:items-center"
            sheetFilters={
                <>
                    <SingleSelect
                        label="Status płatności"
                        placeholder="Wybierz status"
                        options={financeStatusOptions}
                        value={filters.status}
                        onValueChange={setStatus}
                        containerClassName="w-full"
                    />

                    <FilterSheetField
                        id="finance-date-range"
                        label="Zakres dat"
                    >
                        <DatePicker
                            id="finance-date-range"
                            mode="range"
                            value={{ from: filters.od, to: filters.do }}
                            onValueChange={setDateRange}
                            placeholder="Wybierz zakres dat"
                        />
                    </FilterSheetField>
                </>
            }
        >
            <SingleSelect
                label="Kategoria"
                placeholder="Kategoria"
                showLabel={false}
                options={categoryOptions}
                value={filters.kategoria}
                onValueChange={setCategory}
                containerClassName="w-full min-w-0 sm:flex-1"
                triggerClassName="min-w-0 overflow-hidden"
            />
        </EntitySearchFilters>
    );
};
