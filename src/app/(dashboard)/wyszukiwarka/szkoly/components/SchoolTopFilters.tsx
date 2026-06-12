import type { ReactNode } from 'react';

import { SearchInput } from '@/components/inputs/SearchInput';
import { SingleSelect, type SelectOption } from '@/components/select';
import { Label } from '@/components/ui/label';

interface SchoolTopFiltersProps {
    advancedFilters: ReactNode;
    categoryOptions: SelectOption[];
    kategoria: string;
    nazwa: string;
    sortByOptions: SelectOption[];
    sortowanie: string;
    onCategoryChange: (value: string | null) => void;
    onNameChange: (value: string | null) => void;
    onSortChange: (value: string | null) => void;
}

export const SchoolTopFilters = ({
    advancedFilters,
    categoryOptions,
    kategoria,
    nazwa,
    sortByOptions,
    sortowanie,
    onCategoryChange,
    onNameChange,
    onSortChange,
}: SchoolTopFiltersProps) => (
    <>
        <div className="space-y-2">
            <Label htmlFor="name" className="sr-only">
                Nazwa szkoły
            </Label>
            <SearchInput
                id="name"
                placeholder="Szukaj szkoły jazdy..."
                value={nazwa}
                onChange={(event) => onNameChange(event.target.value)}
                onClear={() => onNameChange(null)}
                className="w-full"
            />
        </div>

        <div className="grid min-w-0 gap-2 sm:grid-cols-[minmax(0,1fr)_8rem_auto] sm:items-center">
            <SingleSelect
                label="Kategoria"
                placeholder="Wybierz kategorię"
                showLabel={false}
                options={categoryOptions}
                value={kategoria}
                onValueChange={onCategoryChange}
                containerClassName="min-w-0"
                triggerClassName="min-w-0 overflow-hidden"
            />

            <SingleSelect
                label="Sortowanie"
                showLabel={false}
                showClearOption={false}
                options={sortByOptions}
                value={sortowanie}
                onValueChange={onSortChange}
                containerClassName="min-w-0"
            />

            <div className="justify-self-start sm:justify-self-end">
                {advancedFilters}
            </div>
        </div>
    </>
);
