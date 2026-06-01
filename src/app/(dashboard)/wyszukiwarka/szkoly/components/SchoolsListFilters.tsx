import { useState, type TransitionStartFunction } from 'react';

import { debounce, parseAsIndex, parseAsString, useQueryStates } from 'nuqs';

import { FiltersSheet } from '@/components/FiltersSheet';
import type { SelectOption } from '@/components/select';

import type { LicenseCategory } from '@/lib/category';

import {
    SchoolActiveFilters,
    type ActiveFilterChip,
} from './SchoolActiveFilters';
import { SchoolAdvancedFilters } from './SchoolAdvancedFilters';
import { SchoolTopFilters } from './SchoolTopFilters';

interface SchoolFiltersProps {
    categories: LicenseCategory[];
    startTransition: TransitionStartFunction;
}

const formatPriceFilter = (value: string) => {
    const price = Number(value);

    return Number.isFinite(price) ? price.toLocaleString('pl-PL') : value;
};

export const SchoolListFilters = ({
    categories,
    startTransition,
}: SchoolFiltersProps) => {
    const [isOpen, setIsOpen] = useState(false);
    const [isLocating, setIsLocating] = useState(false);
    const [locationError, setLocationError] = useState('');

    const categoryOptions = categories.map((category) => ({
        label: `${category.name} - ${category.description}`,
        value: category.code,
        disabled: !category.eligibility.canStartCourse,
    }));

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

    const hasLocationFilter = Boolean(latitude && longitude);
    const hasInstallmentsFilter = raty === 'true';
    const hasVerifiedFilter = tylkoZweryfikowane === 'true';
    const hasAvailableNowFilter = dostepneTeraz === 'true';

    const sortByOptions: SelectOption[] = [
        { label: 'Oceny', value: 'rating' },
        { label: 'Cena', value: 'price' },
        { label: 'Zdawalność', value: 'pass_rate' },
        ...(hasLocationFilter
            ? [{ label: 'Odległość', value: 'distance' }]
            : []),
    ];

    const selectedCategoryLabel = categories.find(
        (category) => category.code === kategoria,
    )?.name;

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

    const activeAdvancedFiltersCount = [
        miasto,
        hasLocationFilter ? 'location' : '',
        cenaOd,
        cenaDo,
        hasInstallmentsFilter ? 'installments' : '',
        minOcena,
        minZdawalnosc,
        minGodzinPraktyki,
        hasVerifiedFilter ? 'verified' : '',
        hasAvailableNowFilter ? 'available' : '',
    ].filter(Boolean).length;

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

    const activeFilters: ActiveFilterChip[] = [];

    if (nazwa) {
        activeFilters.push({
            key: 'nazwa',
            label: `Nazwa: ${nazwa}`,
            onRemove: () => setNameQuery(null),
        });
    }
    if (kategoria) {
        activeFilters.push({
            key: 'kategoria',
            label: `Kategoria: ${selectedCategoryLabel || kategoria}`,
            onRemove: () => setCategoryName(null),
        });
    }
    if (miasto) {
        activeFilters.push({
            key: 'miasto',
            label: `Miasto: ${miasto}`,
            onRemove: () => setCity(null),
        });
    }
    if (cenaOd) {
        activeFilters.push({
            key: 'cenaOd',
            label: `Cena od ${formatPriceFilter(cenaOd)} zł`,
            onRemove: () => setPriceFrom(null),
        });
    }
    if (cenaDo) {
        activeFilters.push({
            key: 'cenaDo',
            label: `Cena do ${formatPriceFilter(cenaDo)} zł`,
            onRemove: () => setPriceTo(null),
        });
    }
    if (hasInstallmentsFilter) {
        activeFilters.push({
            key: 'raty',
            label: 'Raty dostępne',
            onRemove: () => setInstallments(false),
        });
    }
    if (minOcena) {
        activeFilters.push({
            key: 'minOcena',
            label: `Ocena od ${minOcena.replace('.', ',')}`,
            onRemove: () => setMinRating(null),
        });
    }
    if (minZdawalnosc) {
        activeFilters.push({
            key: 'minZdawalnosc',
            label: `Zdawalność od ${minZdawalnosc}%`,
            onRemove: () => setMinPassRate(null),
        });
    }
    if (minGodzinPraktyki) {
        activeFilters.push({
            key: 'minGodzinPraktyki',
            label: `Praktyka od ${minGodzinPraktyki} h`,
            onRemove: () => setMinPracticeHours(null),
        });
    }
    if (hasVerifiedFilter) {
        activeFilters.push({
            key: 'tylkoZweryfikowane',
            label: 'Zweryfikowane OSK',
            onRemove: () => setVerifiedOnly(false),
        });
    }
    if (hasAvailableNowFilter) {
        activeFilters.push({
            key: 'dostepneTeraz',
            label: 'Możesz rozpocząć teraz',
            onRemove: () => setAvailableNow(false),
        });
    }
    if (hasLocationFilter) {
        activeFilters.push({
            key: 'location',
            label: `Do ${radiusKm || '10'} km od Ciebie`,
            onRemove: clearLocationFilter,
        });
    }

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

    return (
        <div className="space-y-3">
            <SchoolTopFilters
                advancedFilters={
                    <FiltersSheet
                        open={isOpen}
                        onOpenChange={setIsOpen}
                        activeFiltersCount={activeAdvancedFiltersCount}
                        onClear={clearSheetFilters}
                    >
                        <SchoolAdvancedFilters
                            cenaOd={cenaOd}
                            cenaDo={cenaDo}
                            hasAvailableNowFilter={hasAvailableNowFilter}
                            hasInstallmentsFilter={hasInstallmentsFilter}
                            hasLocationFilter={hasLocationFilter}
                            hasVerifiedFilter={hasVerifiedFilter}
                            isLocating={isLocating}
                            locationError={locationError}
                            minGodzinPraktyki={minGodzinPraktyki}
                            minOcena={minOcena}
                            minZdawalnosc={minZdawalnosc}
                            miasto={miasto}
                            radiusKm={radiusKm}
                            onAvailableNowChange={setAvailableNow}
                            onCityChange={setCity}
                            onClearLocation={clearLocationFilter}
                            onInstallmentsChange={setInstallments}
                            onMinPassRateChange={setMinPassRate}
                            onMinPracticeHoursChange={setMinPracticeHours}
                            onMinRatingChange={setMinRating}
                            onPriceFromChange={setPriceFrom}
                            onPriceToChange={setPriceTo}
                            onRadiusChange={setRadius}
                            onRequestLocation={requestLocation}
                            onVerifiedOnlyChange={setVerifiedOnly}
                        />
                    </FiltersSheet>
                }
                categoryOptions={categoryOptions}
                kategoria={kategoria}
                nazwa={nazwa}
                sortByOptions={sortByOptions}
                sortowanie={sortowanie}
                onCategoryChange={setCategoryName}
                onNameChange={setNameQuery}
                onSortChange={setSortBy}
            />

            <SchoolActiveFilters
                activeFilters={activeFilters}
                onClearAll={clearAllFilters}
            />
        </div>
    );
};
