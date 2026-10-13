'use client';

import type { TransitionStartFunction } from 'react';

import { debounce, parseAsIndex, parseAsString, useQueryStates } from 'nuqs';

import {
    EntitySearchFilters,
    createNullableFilterSetter,
} from '@/components/entity/filters';
import {
    SearchableSelect,
    SingleSelect,
    type SelectOption,
} from '@/components/select';

import {
    getLicenseCategoryNameOptions,
    type LicenseCategory,
} from '@/lib/category';
import type { LessonSchedulingOptions } from '@/lib/lesson/schemas';

const termOptions: SelectOption[] = [
    { label: 'Dzisiaj', value: 'today' },
    { label: 'Jutro', value: 'tomorrow' },
    { label: 'Najbliższe 7 dni', value: 'next_7_days' },
];

export const UpcomingLessonsFilters = ({
    startTransition,
    categories,
    instructors,
    showTermFilter = true,
}: {
    startTransition: TransitionStartFunction;
    categories: LicenseCategory[];
    instructors: LessonSchedulingOptions['instructors'];
    showTermFilter?: boolean;
}) => {
    const categoryOptions: SelectOption[] =
        getLicenseCategoryNameOptions(categories);

    const instructorOptions: SelectOption[] = instructors.map((instructor) => ({
        value: instructor.uuid,
        label: instructor.name,
    }));

    const [{ szukaj, termin, kategoria, instruktor }, setFilters] =
        useQueryStates(
            {
                szukaj: parseAsString.withDefault(''),
                termin: parseAsString.withDefault(''),
                kategoria: parseAsString.withDefault(''),
                instruktor: parseAsString.withDefault(''),
                strona: parseAsIndex.withDefault(0),
            },
            {
                shallow: false,
                limitUrlUpdates: debounce(200),
                startTransition,
            },
        );

    const setSearchQuery = createNullableFilterSetter(setFilters, 'szukaj');
    const setTerm = createNullableFilterSetter(setFilters, 'termin');
    const setCategory = createNullableFilterSetter(setFilters, 'kategoria');
    const setInstructor = createNullableFilterSetter(setFilters, 'instruktor');

    return (
        <EntitySearchFilters
            card={false}
            searchId="lesson-search"
            searchLabel="Szukaj kursanta"
            searchPlaceholder="Szukaj kursanta..."
            searchValue={szukaj}
            onSearchChange={setSearchQuery}
            onSearchClear={() => setSearchQuery(null)}
        >
            {showTermFilter && (
                <SingleSelect
                    label="Termin"
                    showLabel={false}
                    placeholder="Wszystkie terminy"
                    options={termOptions}
                    value={termin}
                    onValueChange={setTerm}
                    containerClassName="w-full"
                />
            )}

            {/* An instructor sees only themselves: one name is no filter. */}
            {instructorOptions.length > 1 && (
                <SearchableSelect
                    label="Instruktor"
                    showLabel={false}
                    placeholder="Wszyscy instruktorzy"
                    options={instructorOptions}
                    searchPlaceholder="Szukaj instruktora"
                    emptyText="Nie znaleźliśmy takiego instruktora."
                    value={instruktor}
                    onValueChange={setInstructor}
                    containerClassName="flex-1 sm:w-56 sm:flex-none"
                />
            )}

            <SingleSelect
                label="Kategoria"
                showLabel={false}
                placeholder="Kategoria"
                options={categoryOptions}
                value={kategoria}
                onValueChange={setCategory}
                containerClassName="flex-1 sm:w-48 sm:flex-none"
            />
        </EntitySearchFilters>
    );
};
