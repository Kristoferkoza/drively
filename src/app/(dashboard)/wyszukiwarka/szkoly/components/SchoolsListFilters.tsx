import { useState, type TransitionStartFunction } from 'react';

import { debounce, parseAsIndex, parseAsString, useQueryStates } from 'nuqs';

import { FiltersSheet } from '@/components/FiltersSheet';
import { SearchInput } from '@/components/inputs/SearchInput';
import { SingleSelect, type SelectOption } from '@/components/select';
import { Label } from '@/components/ui/label';

import type { LicenseCategory } from '@/lib/category';

interface SchoolFiltersProps {
    categories: LicenseCategory[];
    startTransition: TransitionStartFunction;
}

export const SchoolListFilters = ({
    categories,
    startTransition,
}: SchoolFiltersProps) => {
    const [isOpen, setIsOpen] = useState(false);

    const categoryOptions = categories.map((category) => ({
        label: `${category.name} - ${category.description}`,
        value: category.code,
        disabled: !category.eligibility.canStartCourse,
    }));

    const sortByOptions: SelectOption[] = [
        { label: 'Oceny', value: 'rating' },
        { label: 'Cena', value: 'price' },
        { label: 'Zdawalność', value: 'pass_rate' },
    ];

    const [{ nazwa, kategoria, sortowanie, miasto }, setFilters] =
        useQueryStates(
            {
                nazwa: parseAsString.withDefault(''),
                kategoria: parseAsString.withDefault(''),
                sortowanie: parseAsString.withDefault('rating'),
                miasto: parseAsString.withDefault(''),
                page: parseAsIndex.withDefault(0),
            },
            {
                shallow: false,
                limitUrlUpdates: debounce(200),
                startTransition,
            },
        );

    const setNameQuery = (value: string | null) => {
        void setFilters({ nazwa: value || null, page: 0 });
    };

    const setCategoryName = (value: string | null) => {
        void setFilters({ kategoria: value || null, page: 0 });
    };

    const setSortBy = (value: string | null) => {
        void setFilters({ sortowanie: value || 'rating', page: 0 });
    };

    const setCity = (value: string | null) => {
        void setFilters({ miasto: value || null, page: 0 });
    };

    const activeFiltersCount = [miasto].filter(Boolean).length;

    const clearSheetFilters = () => {
        setCity(null);
    };

    return (
        <div className="space-y-3">
            <div className="space-y-2">
                <Label htmlFor="name" className="sr-only">
                    Nazwa szkoły
                </Label>
                <SearchInput
                    id="name"
                    placeholder="Szukaj szkoły jazdy..."
                    value={nazwa}
                    onChange={(e) => setNameQuery(e.target.value)}
                    onClear={() => setNameQuery(null)}
                    className="w-full"
                />
            </div>

            <div className="flex min-w-0 items-center gap-2">
                <SingleSelect
                    label="Kategoria"
                    placeholder="Wybierz kategorię"
                    showLabel={false}
                    options={categoryOptions}
                    value={kategoria}
                    onValueChange={setCategoryName}
                    containerClassName="flex-1 min-w-0"
                    triggerClassName="min-w-0 overflow-hidden"
                />

                <SingleSelect
                    label="Sortowanie"
                    showLabel={false}
                    showClearOption={false}
                    options={sortByOptions}
                    value={sortowanie}
                    onValueChange={setSortBy}
                    containerClassName="w-30"
                />

                <FiltersSheet
                    open={isOpen}
                    onOpenChange={setIsOpen}
                    activeFiltersCount={activeFiltersCount}
                    onClear={clearSheetFilters}
                >
                    <div className="space-y-2">
                        <Label htmlFor="city" className="sr-only">
                            Miasto
                        </Label>
                        <SearchInput
                            id="city"
                            placeholder="Wpisz miasto"
                            value={miasto}
                            onChange={(e) => setCity(e.target.value)}
                            onClear={() => setCity(null)}
                            className="w-full max-w-90 min-w-50"
                        />
                    </div>
                </FiltersSheet>
            </div>
        </div>
    );
};
