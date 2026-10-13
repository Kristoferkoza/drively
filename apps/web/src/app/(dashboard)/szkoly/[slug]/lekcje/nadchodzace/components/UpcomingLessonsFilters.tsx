'use client';

import type { TransitionStartFunction } from 'react';

import { debounce, parseAsIndex, parseAsString, useQueryStates } from 'nuqs';

import {
    EntitySearchFilters,
    createNullableFilterSetter,
} from '@/components/entity/filters';
import { SingleSelect, type SelectOption } from '@/components/select';

import {
    getLicenseCategoryNameOptions,
    type LicenseCategory,
} from '@/lib/category';

const termOptions: SelectOption[] = [
    { label: 'Dzisiaj', value: 'today' },
    { label: 'Jutro', value: 'tomorrow' },
    { label: 'Najbliższe 7 dni', value: 'next_7_days' },
];

export const UpcomingLessonsFilters = ({
    startTransition,
    categories,
    showTermFilter = true,
}: {
    startTransition: TransitionStartFunction;
    categories: LicenseCategory[];
    showTermFilter?: boolean;
}) => {
    const categoryOptions: SelectOption[] =
        getLicenseCategoryNameOptions(categories);

    const [{ szukaj, termin, kategoria }, setFilters] = useQueryStates(
        {
            szukaj: parseAsString.withDefault(''),
            termin: parseAsString.withDefault(''),
            kategoria: parseAsString.withDefault(''),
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
