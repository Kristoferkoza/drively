'use client';

import type { TransitionStartFunction } from 'react';

import { debounce, parseAsIndex, parseAsString, useQueryStates } from 'nuqs';

import {
    EntitySearchFilters,
    createClearFiltersHandler,
    createFilterValueSetter,
} from '@/components/entity/filters';
import { SearchableSelect, SingleSelect } from '@/components/select';

import {
    getLicenseCategoryShortOptions,
    type LicenseCategory,
} from '@/lib/category';

import {
    studentInstructorOptions,
    studentPaymentOptions,
    studentProgressOptions,
    studentReceivablesOptions,
    studentSortOptions,
    studentStageOptions,
    studentStatusOptions,
} from '../lib/constants';

interface StudentListFiltersProps {
    startTransition: TransitionStartFunction;
    categories: LicenseCategory[];
}

export const StudentListFilters = ({
    startTransition,
    categories,
}: StudentListFiltersProps) => {
    const categoryOptions = getLicenseCategoryShortOptions(categories);

    const [
        {
            szukaj,
            kategoria,
            sortowanie,
            status,
            instruktor,
            platnosc,
            postep,
            etap,
            naleznosci,
        },
        setFilters,
    ] = useQueryStates(
        {
            szukaj: parseAsString.withDefault(''),
            kategoria: parseAsString.withDefault(''),
            sortowanie: parseAsString.withDefault('name-asc'),
            status: parseAsString.withDefault(''),
            instruktor: parseAsString.withDefault(''),
            platnosc: parseAsString.withDefault(''),
            postep: parseAsString.withDefault(''),
            etap: parseAsString.withDefault(''),
            naleznosci: parseAsString.withDefault(''),
            strona: parseAsIndex.withDefault(0),
        },
        { shallow: false, startTransition, limitUrlUpdates: debounce(200) },
    );

    const setSearch = createFilterValueSetter(setFilters, 'szukaj');
    const setCategory = createFilterValueSetter(setFilters, 'kategoria');
    const setSortBy = createFilterValueSetter(setFilters, 'sortowanie', {
        emptyValue: 'name-asc',
    });
    const setStatus = createFilterValueSetter(setFilters, 'status');
    const setInstructor = createFilterValueSetter(setFilters, 'instruktor');
    const setPayment = createFilterValueSetter(setFilters, 'platnosc');
    const setProgress = createFilterValueSetter(setFilters, 'postep');
    const setStage = createFilterValueSetter(setFilters, 'etap');
    const setReceivables = createFilterValueSetter(setFilters, 'naleznosci');

    const activeFiltersCount = [
        status,
        instruktor,
        platnosc,
        postep,
        etap,
        naleznosci,
    ].filter(Boolean).length;

    const clearSheetFilters = createClearFiltersHandler(setFilters, {
        status: '',
        instruktor: '',
        platnosc: '',
        postep: '',
        etap: '',
        naleznosci: '',
    });

    return (
        <EntitySearchFilters
            card={false}
            searchId="student-search"
            searchLabel="Szukaj kursanta"
            searchPlaceholder="Szukaj kursanta..."
            searchValue={szukaj}
            onSearchChange={setSearch}
            onSearchClear={() => setSearch(null)}
            activeFiltersCount={activeFiltersCount}
            onClearSheetFilters={clearSheetFilters}
            inlineControlsClassName="flex-col items-stretch sm:flex-row sm:items-center"
            sheetFilters={
                <>
                    <SingleSelect
                        label="Status kursu"
                        placeholder="Wybierz status"
                        options={studentStatusOptions}
                        value={status}
                        onValueChange={setStatus}
                        containerClassName="w-full"
                    />
                    <SearchableSelect
                        label="Instruktor"
                        placeholder="Wybierz przypisanie"
                        options={studentInstructorOptions}
                        searchPlaceholder="Szukaj instruktora"
                        emptyText="Nie znaleźliśmy takiego instruktora."
                        value={instruktor}
                        onValueChange={setInstructor}
                        containerClassName="w-full"
                    />
                    <SingleSelect
                        label="Płatność"
                        placeholder="Wybierz status płatności"
                        options={studentPaymentOptions}
                        value={platnosc}
                        onValueChange={setPayment}
                        containerClassName="w-full"
                    />
                    <SingleSelect
                        label="Postęp"
                        placeholder="Wybierz postęp"
                        options={studentProgressOptions}
                        value={postep}
                        onValueChange={setProgress}
                        containerClassName="w-full"
                    />
                    <SingleSelect
                        label="Etap kursu"
                        placeholder="Wybierz etap"
                        options={studentStageOptions}
                        value={etap}
                        onValueChange={setStage}
                        containerClassName="w-full"
                    />
                    <SingleSelect
                        label="Należności"
                        placeholder="Wybierz wiek zaległości"
                        options={studentReceivablesOptions}
                        value={naleznosci}
                        onValueChange={setReceivables}
                        containerClassName="w-full"
                    />
                </>
            }
        >
            <SingleSelect
                label="Kategoria"
                placeholder="Kategoria"
                showLabel={false}
                options={categoryOptions}
                value={kategoria}
                onValueChange={setCategory}
                containerClassName="w-full min-w-0 sm:flex-1"
                triggerClassName="min-w-0 overflow-hidden"
            />

            <SingleSelect
                label="Sortowanie"
                showLabel={false}
                showClearOption={false}
                options={studentSortOptions}
                value={sortowanie}
                onValueChange={setSortBy}
                containerClassName="w-full sm:w-48"
            />
        </EntitySearchFilters>
    );
};
