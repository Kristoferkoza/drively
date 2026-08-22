'use client';

import { useState, type TransitionStartFunction } from 'react';

import { FiltersSheet } from '@/components/FiltersSheet';
import { LocationPicker } from '@/components/school-search/location/LocationPicker';
import type { SearchCity } from '@/components/school-search/schemas';
import { useSchoolSearchFilters } from '@/components/school-search/use-school-search-filters';

import type { LicenseCategory } from '@/lib/category';

import { SchoolActiveFilters } from './SchoolActiveFilters';
import { SchoolAdvancedFilters } from './SchoolAdvancedFilters';
import { SchoolTopFilters } from './SchoolTopFilters';

interface SchoolFiltersProps {
    categories: LicenseCategory[];
    cities: SearchCity[];
    startTransition: TransitionStartFunction;
}

export const SchoolListFilters = ({
    categories,
    cities,
    startTransition,
}: SchoolFiltersProps) => {
    const [isOpen, setIsOpen] = useState(false);

    const {
        actions,
        activeAdvancedFiltersCount,
        activeFilters,
        categoryOptions,
        filters,
        flags,
        sortByOptions,
    } = useSchoolSearchFilters({ categories, startTransition });

    return (
        <div className="space-y-3">
            <SchoolTopFilters
                advancedFilters={
                    <FiltersSheet
                        open={isOpen}
                        onOpenChange={setIsOpen}
                        activeFiltersCount={activeAdvancedFiltersCount}
                        onClear={actions.clearSheetFilters}
                    >
                        <SchoolAdvancedFilters
                            actions={actions}
                            cities={cities}
                            filters={filters}
                            flags={flags}
                        />
                    </FiltersSheet>
                }
                locationPicker={
                    <LocationPicker
                        actions={actions}
                        cities={cities}
                        filters={filters}
                        flags={flags}
                    />
                }
                categoryOptions={categoryOptions}
                kategoria={filters.kategoria}
                trybKursu={filters.trybKursu}
                nazwa={filters.nazwa}
                sortByOptions={sortByOptions}
                sortowanie={filters.sortowanie}
                onCategoryChange={actions.setCategoryName}
                onCourseModeChange={actions.setCourseMode}
                onNameChange={actions.setNameQuery}
                onSortChange={actions.setSortBy}
            />

            <SchoolActiveFilters
                activeFilters={activeFilters}
                onClearAll={actions.clearAllFilters}
            />
        </div>
    );
};
