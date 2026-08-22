import { type TransitionStartFunction } from 'react';

import { debounce, useQueryStates } from 'nuqs';

import { getSortByOptions } from '@/components/school-search/filter-options';
import type {
    SchoolSearchActions,
    SchoolSearchFilterState,
    SchoolSearchFlags,
} from '@/components/school-search/filter-types';
import { getActiveSchoolFilters } from '@/components/school-search/filters/active-filters';
import { cityToLocationPatch } from '@/components/school-search/location/patches';
import { useSchoolSearchLocation } from '@/components/school-search/location/use-device-location';
import {
    getAllSchoolFiltersResetPatch,
    getLocationFilterResetPatch,
    getSheetFiltersResetPatch,
} from '@/components/school-search/reset-patches';
import {
    DEFAULT_SCHOOL_SEARCH_SORTING,
    createBooleanFilterSetter,
    createStringFilterSetter,
    getSchoolSearchFilters,
    schoolSearchQueryParsers,
    updateSchoolSearchFilters,
} from '@/components/school-search/search-params';

import type { LicenseCategory } from '@/lib/category';

interface UseSchoolSearchFiltersParams {
    categories: LicenseCategory[];
    startTransition: TransitionStartFunction;
}

export const useSchoolSearchFilters = ({
    categories,
    startTransition,
}: UseSchoolSearchFiltersParams): SchoolSearchFilterState => {
    const [queryState, setFilters] = useQueryStates(schoolSearchQueryParsers, {
        shallow: false,
        limitUrlUpdates: debounce(200),
        startTransition,
    });

    const filters = getSchoolSearchFilters(queryState);
    const {
        cenaDo,
        cenaOd,
        dostepneTeraz,
        kategoria,
        szerokosc,
        dlugosc,
        miasto,
        minGodzinPraktyki,
        minOcena,
        minZdawalnosc,
        promienKm,
        raty,
        sortowanie,
        tylkoZweryfikowane,
        trybTeorii,
        weekend,
    } = filters;

    const { clearLocationError, isLocating, locationError, requestLocation } =
        useSchoolSearchLocation({ promienKm, setFilters });

    const flags: SchoolSearchFlags = {
        hasAvailableNowFilter: dostepneTeraz === 'true',
        hasInstallmentsFilter: raty === 'true',
        hasLocationFilter: Boolean(szerokosc && dlugosc),
        hasVerifiedFilter: tylkoZweryfikowane === 'true',
        hasTheoryModeFilter: Boolean(trybTeorii),
        hasWeekendFilter: weekend === 'true',
        isLocating,
        locationError,
    };

    const clearLocationFilter = () => {
        void setFilters(getLocationFilterResetPatch(sortowanie));
        clearLocationError();
    };

    const clearSheetFilters = () => {
        void setFilters(getSheetFiltersResetPatch(sortowanie));
        clearLocationError();
    };

    const clearAllFilters = () => {
        void setFilters(getAllSchoolFiltersResetPatch());
        clearLocationError();
    };

    const actions: SchoolSearchActions = {
        clearAllFilters,
        clearLocationFilter,
        clearSheetFilters,
        requestLocation,
        setAvailableNow: createBooleanFilterSetter(setFilters, 'dostepneTeraz'),
        setCategoryName: (value) => {
            updateSchoolSearchFilters(setFilters, {
                kategoria: value || null,
                trybKursu: value ? filters.trybKursu || null : null,
            });
        },
        setCourseMode: createStringFilterSetter(setFilters, 'trybKursu'),
        setCity: createStringFilterSetter(setFilters, 'miasto'),
        setCityPoint: (city) => {
            if (!city) {
                void setFilters({
                    ...getLocationFilterResetPatch(sortowanie),
                    miasto: null,
                });
                clearLocationError();
                return;
            }

            void setFilters(cityToLocationPatch(city, sortowanie, promienKm));
            clearLocationError();
        },
        setInstallments: createBooleanFilterSetter(setFilters, 'raty'),
        setTheoryMode: createStringFilterSetter(setFilters, 'trybTeorii'),
        setCourseStartBy: createStringFilterSetter(setFilters, 'startDo'),
        setWeekend: createBooleanFilterSetter(setFilters, 'weekend'),
        setMinPassRate: createStringFilterSetter(setFilters, 'minZdawalnosc'),
        setMinPracticeHours: createStringFilterSetter(
            setFilters,
            'minGodzinPraktyki',
        ),
        setMinRating: createStringFilterSetter(setFilters, 'minOcena'),
        setNameQuery: createStringFilterSetter(setFilters, 'nazwa'),
        setPriceFrom: createStringFilterSetter(setFilters, 'cenaOd'),
        setPriceTo: createStringFilterSetter(setFilters, 'cenaDo'),
        setRadius: createStringFilterSetter(setFilters, 'promienKm'),
        setSortBy: createStringFilterSetter(
            setFilters,
            'sortowanie',
            DEFAULT_SCHOOL_SEARCH_SORTING,
        ),
        setVerifiedOnly: createBooleanFilterSetter(
            setFilters,
            'tylkoZweryfikowane',
        ),
    };

    const selectedCategoryLabel = categories.find(
        (category) => category.code === kategoria,
    )?.name;

    const categoryOptions = categories.map((category) => ({
        label: `${category.name} - ${category.description}`,
        value: category.code,
        disabled: !category.eligibility.canStartCourse,
    }));

    const activeAdvancedFiltersCount = [
        miasto,
        flags.hasLocationFilter ? 'location' : '',
        cenaOd,
        cenaDo,
        flags.hasInstallmentsFilter ? 'installments' : '',
        minOcena,
        minZdawalnosc,
        minGodzinPraktyki,
        flags.hasVerifiedFilter ? 'verified' : '',
        flags.hasAvailableNowFilter ? 'available' : '',
    ].filter(Boolean).length;

    return {
        actions,
        activeAdvancedFiltersCount,
        activeFilters: getActiveSchoolFilters({
            actions,
            filters,
            flags,
            selectedCategoryLabel,
        }),
        categoryOptions,
        filters,
        flags,
        sortByOptions: getSortByOptions(flags.hasLocationFilter),
    };
};
