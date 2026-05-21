'use client';

import type { TransitionStartFunction } from 'react';

import { debounce, parseAsString, useQueryState } from 'nuqs';

import { SearchInput } from '@/components/inputs/SearchInput';
import { SingleSelect, type SelectOption } from '@/components/select';
import { Label } from '@/components/ui/label';

import { licenseCategories } from '@/lib/category';

const termOptions: SelectOption[] = [
    { label: 'Dzisiaj', value: 'today' },
    { label: 'Jutro', value: 'tomorrow' },
    { label: 'Najbliższe 7 dni', value: 'next_7_days' },
];

export const UpcomingLessonsFilters = ({
    startTransition,
}: {
    startTransition: TransitionStartFunction;
}) => {
    const categoryOptions: SelectOption[] = licenseCategories.map(
        (category) => ({
            label: category.name,
            value: category.code,
        }),
    );

    const [searchQuery, setSearchQuery] = useQueryState(
        'szukaj',
        parseAsString.withDefault('').withOptions({
            shallow: false,
            limitUrlUpdates: debounce(200),
            startTransition,
        }),
    );

    const [term, setTerm] = useQueryState(
        'termin',
        parseAsString.withDefault('').withOptions({
            shallow: false,
            startTransition,
        }),
    );

    const [category, setCategory] = useQueryState(
        'kategoria',
        parseAsString.withDefault('').withOptions({
            shallow: false,
            startTransition,
        }),
    );

    return (
        <div className="space-y-3">
            <div className="space-y-2 w-full">
                <Label htmlFor="lesson-search" className="sr-only">
                    Szukaj kursanta
                </Label>
                <SearchInput
                    id="lesson-search"
                    placeholder="Szukaj kursanta..."
                    value={searchQuery}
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
                    value={term}
                    onValueChange={setTerm}
                    containerClassName="w-full"
                />

                <SingleSelect
                    label="Kategoria"
                    showLabel={false}
                    placeholder="Kategoria"
                    options={categoryOptions}
                    value={category}
                    onValueChange={setCategory}
                    containerClassName="w-36"
                />
            </div>
        </div>
    );
};
