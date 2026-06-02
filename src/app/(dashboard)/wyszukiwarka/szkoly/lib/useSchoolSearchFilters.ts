import { useState, type TransitionStartFunction } from 'react';

import { debounce, parseAsIndex, parseAsString, useQueryStates } from 'nuqs';

import type { LicenseCategory } from '@/lib/category';

import { getSortByOptions } from './filterOptions';
import type {
    SchoolSearchActions,
    SchoolSearchFilterState,
    SchoolSearchFilters,
    SchoolSearchFlags,
} from './filterTypes';
import { getActiveSchoolFilters } from './getActiveSchoolFilters';

interface UseSchoolSearchFiltersParams {
    categories: LicenseCategory[];
    startTransition: TransitionStartFunction;
}

export const useSchoolSearchFilters = ({
    categories,
    startTransition,
}: UseSchoolSearchFiltersParams): SchoolSearchFilterState => {
    const [isLocating, setIsLocating] = useState(false);
    const [locationError, setLocationError] = useState('');

    const [
        {
            nazwa,
            kategoria,
            sortowanie,
            miasto,
            latitude,
            longitude,
            radiusKm,
            cenaOd,
            cenaDo,
            raty,
            minOcena,
            minZdawalnosc,
            minGodzinPraktyki,
            tylkoZweryfikowane,
            dostepneTeraz,
        },
        setFilters,
    ] = useQueryStates(
        {
            nazwa: parseAsString.withDefault(''),
            kategoria: parseAsString.withDefault(''),
            sortowanie: parseAsString.withDefault('rating'),
            miasto: parseAsString.withDefault(''),
            latitude: parseAsString.withDefault(''),
            longitude: parseAsString.withDefault(''),
            radiusKm: parseAsString.withDefault(''),
            cenaOd: parseAsString.withDefault(''),
            cenaDo: parseAsString.withDefault(''),
            raty: parseAsString.withDefault(''),
            minOcena: parseAsString.withDefault(''),
            minZdawalnosc: parseAsString.withDefault(''),
            minGodzinPraktyki: parseAsString.withDefault(''),
            tylkoZweryfikowane: parseAsString.withDefault(''),
            dostepneTeraz: parseAsString.withDefault(''),
            page: parseAsIndex.withDefault(0),
        },
        {
            shallow: false,
            limitUrlUpdates: debounce(200),
            startTransition,
        },
    );

    const filters: SchoolSearchFilters = {
        nazwa,
        kategoria,
        sortowanie,
        miasto,
        latitude,
        longitude,
        radiusKm,
        cenaOd,
        cenaDo,
        raty,
        minOcena,
        minZdawalnosc,
        minGodzinPraktyki,
        tylkoZweryfikowane,
        dostepneTeraz,
    };

    const flags: SchoolSearchFlags = {
        hasAvailableNowFilter: dostepneTeraz === 'true',
        hasInstallmentsFilter: raty === 'true',
        hasLocationFilter: Boolean(latitude && longitude),
        hasVerifiedFilter: tylkoZweryfikowane === 'true',
        isLocating,
        locationError,
    };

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

    const setRadius = (value: string | null) => {
        void setFilters({ radiusKm: value || null, page: 0 });
    };

    const setPriceFrom = (value: string | null) => {
        void setFilters({ cenaOd: value || null, page: 0 });
    };

    const setPriceTo = (value: string | null) => {
        void setFilters({ cenaDo: value || null, page: 0 });
    };

    const setInstallments = (checked: boolean) => {
        void setFilters({ raty: checked ? 'true' : null, page: 0 });
    };

    const setMinRating = (value: string | null) => {
        void setFilters({ minOcena: value || null, page: 0 });
    };

    const setMinPassRate = (value: string | null) => {
        void setFilters({ minZdawalnosc: value || null, page: 0 });
    };

    const setMinPracticeHours = (value: string | null) => {
        void setFilters({ minGodzinPraktyki: value || null, page: 0 });
    };

    const setVerifiedOnly = (checked: boolean) => {
        void setFilters({
            tylkoZweryfikowane: checked ? 'true' : null,
            page: 0,
        });
    };

    const setAvailableNow = (checked: boolean) => {
        void setFilters({
            dostepneTeraz: checked ? 'true' : null,
            page: 0,
        });
    };

    const clearLocationFilter = () => {
        void setFilters({
            latitude: null,
            longitude: null,
            radiusKm: null,
            sortowanie: sortowanie === 'distance' ? 'rating' : sortowanie,
            page: 0,
        });
        setLocationError('');
    };

    const clearSheetFilters = () => {
        void setFilters({
            miasto: null,
            latitude: null,
            longitude: null,
            radiusKm: null,
            cenaOd: null,
            cenaDo: null,
            raty: null,
            minOcena: null,
            minZdawalnosc: null,
            minGodzinPraktyki: null,
            tylkoZweryfikowane: null,
            dostepneTeraz: null,
            sortowanie: sortowanie === 'distance' ? 'rating' : sortowanie,
            page: 0,
        });
        setLocationError('');
    };

    const clearAllFilters = () => {
        void setFilters({
            nazwa: null,
            kategoria: null,
            sortowanie: 'rating',
            miasto: null,
            latitude: null,
            longitude: null,
            radiusKm: null,
            cenaOd: null,
            cenaDo: null,
            raty: null,
            minOcena: null,
            minZdawalnosc: null,
            minGodzinPraktyki: null,
            tylkoZweryfikowane: null,
            dostepneTeraz: null,
            page: 0,
        });
        setLocationError('');
    };

    const requestLocation = () => {
        setLocationError('');

        if (!navigator.geolocation) {
            setLocationError('Twoja przeglądarka nie udostępnia lokalizacji.');
            return;
        }

        setIsLocating(true);
        navigator.geolocation.getCurrentPosition(
            (position) => {
                void setFilters({
                    latitude: position.coords.latitude.toFixed(6),
                    longitude: position.coords.longitude.toFixed(6),
                    radiusKm: radiusKm || '10',
                    sortowanie: 'distance',
                    page: 0,
                });
                setIsLocating(false);
            },
            () => {
                setLocationError(
                    'Nie udało się pobrać lokalizacji. Sprawdź uprawnienia przeglądarki.',
                );
                setIsLocating(false);
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
        );
    };

    const actions: SchoolSearchActions = {
        clearAllFilters,
        clearLocationFilter,
        clearSheetFilters,
        requestLocation,
        setAvailableNow,
        setCategoryName,
        setCity,
        setInstallments,
        setMinPassRate,
        setMinPracticeHours,
        setMinRating,
        setNameQuery,
        setPriceFrom,
        setPriceTo,
        setRadius,
        setSortBy,
        setVerifiedOnly,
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
