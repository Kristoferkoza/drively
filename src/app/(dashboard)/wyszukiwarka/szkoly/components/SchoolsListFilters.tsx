import { useState, type TransitionStartFunction } from 'react';

import { debounce, parseAsString, useQueryState } from 'nuqs';

import { FiltersSheet } from '@/components/FiltersSheet';
import { SearchInput } from '@/components/inputs/SearchInput';
import { SingleSelect, type SelectOption } from '@/components/select';
import { Label } from '@/components/ui/label';

import { licenseCategories } from '@/lib/category';

import { isEligibleForCategory } from '../../wybierz-kategorie/lib/utils';

// interface SchoolFiltersState {
//     search: string;
//     category: string;
//     location: string;
//     radius: number;
//     sortBy: 'rating' | 'price' | 'distance';
// }

interface SchoolFiltersProps {
    startTransition: TransitionStartFunction;
    dateOfBirth: Date;
}

export const SchoolListFilters = ({
    startTransition,
    dateOfBirth,
}: SchoolFiltersProps) => {
    const [isOpen, setIsOpen] = useState(false);

    const categoryOptions = licenseCategories.map((category) => ({
        label: `${category.name} - ${category.description}`,
        value: category.name,
        disabled: !isEligibleForCategory(dateOfBirth, category.minAge),
    }));

    const sortByOptions: SelectOption[] = [
        { label: 'Oceny', value: 'rating' },
        { label: 'Cena', value: 'price' },
        { label: 'Odległość', value: 'distance' },
    ];

    const [nameQuery, setNameQuery] = useQueryState(
        'nazwa',
        parseAsString.withDefault('').withOptions({
            shallow: false,
            limitUrlUpdates: debounce(200),
            startTransition,
        }),
    );

    const [categoryName, setCategoryName] = useQueryState(
        'kategoria',
        parseAsString
            .withDefault('')
            .withOptions({ shallow: false, startTransition }),
    );

    const [sortBy, setSortBy] = useQueryState(
        'sortowanie',
        parseAsString
            .withDefault('rating')
            .withOptions({ shallow: false, startTransition }),
    );

    const [city, setCity] = useQueryState(
        'miasto',
        parseAsString
            .withDefault('')
            .withOptions({ shallow: false, startTransition }),
    );

    // Filters in sheet
    const activeFiltersCount = [city].filter(Boolean).length;

    const clearSheetFilters = () => {
        void setCity('');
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
                    value={nameQuery}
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
                    value={categoryName}
                    onValueChange={setCategoryName}
                    containerClassName="flex-1 min-w-0"
                    triggerClassName="min-w-0 overflow-hidden"
                />

                <SingleSelect
                    label="Sortowanie"
                    showLabel={false}
                    showClearOption={false}
                    options={sortByOptions}
                    value={sortBy}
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
                            value={city}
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
