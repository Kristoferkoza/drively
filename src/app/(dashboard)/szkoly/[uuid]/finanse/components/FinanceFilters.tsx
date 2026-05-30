'use client';

import type { TransitionStartFunction } from 'react';

import { parseAsString, useQueryStates } from 'nuqs';

import { DatePicker } from '@/components/date-picker';
import {
    EntitySearchFilters,
    FilterSheetField,
    useUrlStringFilter,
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

    const [search, setSearch] = useUrlStringFilter({
        key: 'szukaj',
        debounceMs: 200,
        startTransition,
    });
    const [category, setCategory] = useUrlStringFilter({
        key: 'kategoria',
        startTransition,
    });
    const [status, setStatus] = useUrlStringFilter({
        key: 'status',
        startTransition,
    });
    const [{ od: dateFrom, do: dateTo }, setDateFilters] = useQueryStates(
        {
            od: parseAsString.withDefault(''),
            do: parseAsString.withDefault(''),
        },
        { shallow: false, startTransition },
    );

    const activeFiltersCount = [status, dateFrom, dateTo].filter(
        Boolean,
    ).length;

    const setDateRange = (value: { from?: string; to?: string }) => {
        void setDateFilters({
            od: value.from ?? '',
            do: value.to ?? '',
        });
    };

    const clearSheetFilters = () => {
        void setStatus('');
        void setDateFilters({ od: '', do: '' });
    };

    return (
        <EntitySearchFilters
            searchId="finance-search"
            searchLabel="Szukaj kursanta lub kursu"
            searchPlaceholder="Szukaj kursanta, maila lub kursu..."
            searchValue={search}
            onSearchChange={(value) => void setSearch(value)}
            onSearchClear={() => void setSearch(null)}
            activeFiltersCount={activeFiltersCount}
            onClearSheetFilters={clearSheetFilters}
            sheetFilters={
                <>
                    <SingleSelect
                        label="Status płatności"
                        placeholder="Wybierz status"
                        options={financeStatusOptions}
                        value={status}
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
                            value={{ from: dateFrom, to: dateTo }}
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
                value={category}
                onValueChange={setCategory}
                containerClassName="min-w-0 flex-1"
                triggerClassName="min-w-0 overflow-hidden"
            />
        </EntitySearchFilters>
    );
};
