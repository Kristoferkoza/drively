'use client';

import type { TransitionStartFunction } from 'react';

import { debounce, parseAsIndex, parseAsString, useQueryStates } from 'nuqs';

import { SearchInput } from '@/components/inputs/SearchInput';
import { SingleSelect, type SelectOption } from '@/components/select';
import { Label } from '@/components/ui/label';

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
}: {
    startTransition: TransitionStartFunction;
    categories: LicenseCategory[];
}) => {
    const categoryOptions: SelectOption[] = getLicenseCategoryNameOptions(categories);

    const [{ szukaj, termin, kategoria }, setFilters] = useQueryStates(
        {
            szukaj: parseAsString.withDefault(''),
            termin: parseAsString.withDefault(''),
            kategoria: parseAsString.withDefault(''),
            page: parseAsIndex.withDefault(0),
        },
        {
            shallow: false,
            limitUrlUpdates: debounce(200),
            startTransition,
        },
    );

    const setSearchQuery = (value: string | null) => {
        void setFilters({ szukaj: value || null, page: 0 });
    };

    const setTerm = (value: string | null) => {
        void setFilters({ termin: value || null, page: 0 });
    };

    const setCategory = (value: string | null) => {
        void setFilters({ kategoria: value || null, page: 0 });
    };

    return (
        <div className="space-y-3">
            <div className="w-full space-y-2">
                <Label htmlFor="lesson-search" className="sr-only">
                    Szukaj kursanta
                </Label>
                <SearchInput
                    id="lesson-search"
                    placeholder="Szukaj kursanta..."
                    value={szukaj}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onClear={() => setSearchQuery(null)}
                    className="w-full"
                />
            </div>

            <div className="flex min-w-0 items-center gap-2">
                <SingleSelect
                    label="Termin"
                    showLabel={false}
                    placeholder="Wybierz zakres"
                    options={termOptions}
                    value={termin}
                    onValueChange={setTerm}
                    containerClassName="w-full"
                />

                <SingleSelect
                    label="Kategoria"
                    showLabel={false}
                    placeholder="Kategoria"
                    options={categoryOptions}
                    value={kategoria}
                    onValueChange={setCategory}
                    containerClassName="w-36"
                />
            </div>
        </div>
    );
};
