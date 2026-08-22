import type { ReactNode } from 'react';

import { SearchInput } from '@/components/inputs/SearchInput';
import { SingleSelect, type SelectOption } from '@/components/select';
import { Label } from '@/components/ui/label';

import { COURSE_VARIANT_TYPE_OPTIONS } from '@/lib/course-variants';

interface SchoolTopFiltersProps {
    advancedFilters: ReactNode;
    /**
     * Where the learner is searching from. A slot rather than props, because
     * the control owns a popover and its own state, and the top bar only owes
     * it a place to stand.
     */
    locationPicker: ReactNode;
    categoryOptions: SelectOption[];
    kategoria: string;
    trybKursu: string;
    nazwa: string;
    sortByOptions: SelectOption[];
    sortowanie: string;
    onCategoryChange: (value: string | null) => void;
    onCourseModeChange: (value: string | null) => void;
    onNameChange: (value: string | null) => void;
    onSortChange: (value: string | null) => void;
}

export const SchoolTopFilters = ({
    advancedFilters,
    locationPicker,
    categoryOptions,
    kategoria,
    trybKursu,
    nazwa,
    sortByOptions,
    sortowanie,
    onCategoryChange,
    onCourseModeChange,
    onNameChange,
    onSortChange,
}: SchoolTopFiltersProps) => (
    <>
        <div className="grid min-w-0 gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <div className="min-w-0">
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

            {locationPicker}
        </div>

        <div className="grid min-w-0 gap-2 sm:grid-cols-[minmax(0,1fr)_11rem_8rem_auto] sm:items-center">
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
                label="Wariant kursu"
                placeholder={
                    kategoria ? 'Dowolny wariant' : 'Najpierw kategoria'
                }
                showLabel={false}
                options={COURSE_VARIANT_TYPE_OPTIONS}
                value={trybKursu}
                onValueChange={onCourseModeChange}
                disabled={!kategoria}
                containerClassName="min-w-0"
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
