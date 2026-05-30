'use client';

import type { TransitionStartFunction } from 'react';

import { parseAsString, useQueryStates } from 'nuqs';

import { DatePicker } from '@/components/date-picker';
import {
    EntitySearchFilters,
    FilterSheetField,
} from '@/components/entity/filters';
import { SingleSelect } from '@/components/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import {
    courseExamKindOptions,
    courseExamStatusOptions,
    courseExamTypeOptions,
} from '@/lib/course-exams/constants';

interface ExamFiltersProps {
    startTransition: TransitionStartFunction;
}

export const ExamFilters = ({ startTransition }: ExamFiltersProps) => {
    const [filters, setFilters] = useQueryStates(
        {
            szukaj: parseAsString.withDefault(''),
            kategoria: parseAsString.withDefault(''),
            rodzaj: parseAsString.withDefault(''),
            typ: parseAsString.withDefault(''),
            status: parseAsString.withDefault(''),
            od: parseAsString.withDefault(''),
            do: parseAsString.withDefault(''),
            offset: parseAsString.withDefault('0'),
        },
        { shallow: false, startTransition },
    );

    const updateSearch = (value: string | null) => {
        void setFilters({ szukaj: value || '', offset: '0' });
    };

    const updateCategory = (value: string) => {
        void setFilters({ kategoria: value, offset: '0' });
    };

    const updateKind = (value: string) => {
        void setFilters({ rodzaj: value, offset: '0' });
    };

    const updateType = (value: string) => {
        void setFilters({ typ: value, offset: '0' });
    };

    const updateStatus = (value: string) => {
        void setFilters({ status: value, offset: '0' });
    };

    const updateDateRange = (value: { from?: string; to?: string }) => {
        void setFilters({
            od: value.from ?? '',
            do: value.to ?? '',
            offset: '0',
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
            offset: '0',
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
            <div className="min-w-0 flex-1 space-y-2">
                <Label htmlFor="exam-category" className="sr-only">
                    Kategoria
                </Label>
                <Input
                    id="exam-category"
                    value={filters.kategoria}
                    onChange={(event) => updateCategory(event.target.value)}
                    placeholder="Kat."
                    aria-label="Kategoria"
                />
            </div>
        </EntitySearchFilters>
    );
};
