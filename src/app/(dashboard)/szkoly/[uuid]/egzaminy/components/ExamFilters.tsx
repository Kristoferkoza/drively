'use client';

import type { TransitionStartFunction } from 'react';

import { parseAsIndex, parseAsString, useQueryStates } from 'nuqs';

import { DatePicker } from '@/components/date-picker';
import {
    EntitySearchFilters,
    FilterSheetField,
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
            sortowanie: parseAsString.withDefault('date-asc'),
            page: parseAsIndex.withDefault(0),
        },
        { shallow: false, startTransition },
    );

    const updateSearch = (value: string | null) => {
        void setFilters({ szukaj: value || '', page: 0 });
    };

    const updateCategory = (value: string) => {
        void setFilters({ kategoria: value, page: 0 });
    };

    const updateKind = (value: string) => {
        void setFilters({ rodzaj: value, page: 0 });
    };

    const updateType = (value: string) => {
        void setFilters({ typ: value, page: 0 });
    };

    const updateStatus = (value: string) => {
        void setFilters({ status: value, page: 0 });
    };

    const updateSort = (value: string) => {
        void setFilters({ sortowanie: value || 'date-asc', page: 0 });
    };

    const updateDateRange = (value: { from?: string; to?: string }) => {
        void setFilters({
            od: value.from ?? '',
            do: value.to ?? '',
            page: 0,
        });
    };

    const activeFiltersCount = [
        filters.rodzaj,
        filters.typ,
        filters.status,
        filters.od,
        filters.do,
    ].filter(Boolean).length;

    const clearSheetFilters = () => {
        void setFilters({
            rodzaj: '',
            typ: '',
            status: '',
            od: '',
            do: '',
            page: 0,
        });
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
            inlineControlsClassName="flex-col sm:flex-row"
            sheetFilters={
                <>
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
                containerClassName="min-w-0 flex-1"
                triggerClassName="min-w-0 overflow-hidden"
            />

            <SingleSelect
                label="Sortowanie"
                showLabel={false}
                showClearOption={false}
                options={examSortOptions}
                value={filters.sortowanie}
                onValueChange={updateSort}
                containerClassName="w-full sm:w-48"
            />
        </EntitySearchFilters>
    );
};
