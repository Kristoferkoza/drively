'use client';

import type { TransitionStartFunction } from 'react';

import { parseAsIndex, parseAsString, useQueryStates } from 'nuqs';

import { DatePicker } from '@/components/date-picker';
import {
    EntitySearchFilters,
    FilterSheetField,
    createClearFiltersHandler,
    createFilterValueSetter,
    setDateRangeFilter,
} from '@/components/entity/filters';
import { SingleSelect } from '@/components/select';

import {
    getLicenseCategoryShortOptions,
    type LicenseCategory,
} from '@/lib/category';
import {
    courseExamKindOptions,
    courseExamStatusOptions,
    courseExamTypeOptions,
} from '@/lib/course-exams/constants';

const examSortOptions = [
    { value: 'scheduled-first', label: 'Najpierw zaplanowane' },
    { value: 'date-asc', label: 'Termin rosnąco' },
    { value: 'date-desc', label: 'Termin malejąco' },
    { value: 'student', label: 'Kursant A-Z' },
];

interface ExamFiltersProps {
    startTransition: TransitionStartFunction;
    categories: LicenseCategory[];
}

export const ExamFilters = ({
    startTransition,
    categories,
}: ExamFiltersProps) => {
    const categoryOptions = getLicenseCategoryShortOptions(categories);
    const [filters, setFilters] = useQueryStates(
        {
            szukaj: parseAsString.withDefault(''),
            kategoria: parseAsString.withDefault(''),
            rodzaj: parseAsString.withDefault(''),
            typ: parseAsString.withDefault(''),
            status: parseAsString.withDefault(''),
            od: parseAsString.withDefault(''),
            do: parseAsString.withDefault(''),
            sortowanie: parseAsString.withDefault('scheduled-first'),
            strona: parseAsIndex.withDefault(0),
        },
        { shallow: false, startTransition },
    );

    const updateSearch = createFilterValueSetter(setFilters, 'szukaj');
    const updateCategory = createFilterValueSetter(setFilters, 'kategoria');
    const updateKind = createFilterValueSetter(setFilters, 'rodzaj');
    const updateType = createFilterValueSetter(setFilters, 'typ');
    const updateStatus = createFilterValueSetter(setFilters, 'status');
    const updateSort = createFilterValueSetter(setFilters, 'sortowanie', {
        emptyValue: 'scheduled-first',
    });
    const updateDateRange = (value: { from?: string; to?: string }) => {
        setDateRangeFilter(setFilters, 'od', 'do', value);
    };

    const activeFiltersCount = [
        filters.rodzaj,
        filters.typ,
        filters.status,
        filters.od,
        filters.do,
    ].filter(Boolean).length;

    const clearSheetFilters = createClearFiltersHandler(setFilters, {
        rodzaj: '',
        typ: '',
        status: '',
        od: '',
        do: '',
    });

    const sortSelectProps = {
        label: 'Sortowanie',
        showClearOption: false,
        options: examSortOptions,
        value: filters.sortowanie,
        onValueChange: updateSort,
    };

    return (
        <EntitySearchFilters
            searchId="exam-search"
            searchLabel="Szukaj kursanta"
            searchPlaceholder="Szukaj kursanta..."
            searchValue={filters.szukaj}
            onSearchChange={updateSearch}
            onSearchClear={() => updateSearch(null)}
            activeFiltersCount={activeFiltersCount}
            onClearSheetFilters={clearSheetFilters}
            sheetFilters={
                <>
                    {/* On a phone the whole sort value and the category do not
                        fit one row, so the sort leads the sheet there. */}
                    <SingleSelect
                        {...sortSelectProps}
                        containerClassName="w-full sm:hidden"
                    />
                    <SingleSelect
                        label="Rodzaj egzaminu"
                        placeholder="Rodzaj"
                        options={courseExamKindOptions}
                        value={filters.rodzaj}
                        onValueChange={updateKind}
                        containerClassName="w-full"
                    />
                    <SingleSelect
                        label="Typ egzaminu"
                        placeholder="Typ"
                        options={courseExamTypeOptions}
                        value={filters.typ}
                        onValueChange={updateType}
                        containerClassName="w-full"
                    />
                    <SingleSelect
                        label="Status egzaminu"
                        placeholder="Status"
                        options={courseExamStatusOptions}
                        value={filters.status}
                        onValueChange={updateStatus}
                        containerClassName="w-full"
                    />
                    <FilterSheetField id="exam-date-range" label="Zakres dat">
                        <DatePicker
                            id="exam-date-range"
                            mode="range"
                            value={{ from: filters.od, to: filters.do }}
                            onValueChange={updateDateRange}
                            placeholder="Zakres dat"
                            aria-label="Zakres dat egzaminów"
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
                onValueChange={updateCategory}
                containerClassName="flex-1"
                triggerClassName="min-w-0 overflow-hidden"
            />

            <SingleSelect
                {...sortSelectProps}
                showLabel={false}
                containerClassName="hidden sm:grid sm:w-48 sm:flex-none"
            />
        </EntitySearchFilters>
    );
};
