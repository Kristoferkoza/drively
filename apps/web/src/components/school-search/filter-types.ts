import type { SelectOption } from '@/components/select';

import type { SearchCity } from './schemas';

export interface ActiveFilterChip {
    key: string;
    label: string;
    onRemove: () => void;
}

export interface SchoolSearchFilters {
    nazwa: string;
    kategoria: string;
    trybKursu: string;
    sortowanie: string;
    miasto: string;
    szerokosc: string;
    dlugosc: string;
    promienKm: string;
    cenaOd: string;
    cenaDo: string;
    raty: string;
    minOcena: string;
    minZdawalnosc: string;
    minGodzinPraktyki: string;
    tylkoZweryfikowane: string;
    dostepneTeraz: string;
    trybTeorii: string;
    startDo: string;
    weekend: string;
}

export interface SchoolSearchFlags {
    hasAvailableNowFilter: boolean;
    hasInstallmentsFilter: boolean;
    hasTheoryModeFilter: boolean;
    hasWeekendFilter: boolean;
    hasLocationFilter: boolean;
    hasVerifiedFilter: boolean;
    isLocating: boolean;
    locationError: string;
}

export interface SchoolSearchActions {
    clearAllFilters: () => void;
    clearLocationFilter: () => void;
    clearSheetFilters: () => void;
    requestLocation: () => void;
    setAvailableNow: (checked: boolean) => void;
    setCategoryName: (value: string | null) => void;
    setCourseMode: (value: string | null) => void;
    setCity: (value: string | null) => void;
    /**
     * Picking a city from the index, which also sets the reference point from
     * its centroid. Distinct from `setCity`, which only ever filtered by name
     * and left the learner without distances.
     */
    setCityPoint: (city: SearchCity | null) => void;
    setInstallments: (checked: boolean) => void;
    setTheoryMode: (value: string | null) => void;
    setCourseStartBy: (value: string | null) => void;
    setWeekend: (checked: boolean) => void;
    setMinPassRate: (value: string | null) => void;
    setMinPracticeHours: (value: string | null) => void;
    setMinRating: (value: string | null) => void;
    setNameQuery: (value: string | null) => void;
    setPriceFrom: (value: string | null) => void;
    setPriceTo: (value: string | null) => void;
    setRadius: (value: string | null) => void;
    setSortBy: (value: string | null) => void;
    setVerifiedOnly: (checked: boolean) => void;
}

export interface SchoolSearchFilterState {
    actions: SchoolSearchActions;
    activeAdvancedFiltersCount: number;
    activeFilters: ActiveFilterChip[];
    categoryOptions: SelectOption[];
    filters: SchoolSearchFilters;
    flags: SchoolSearchFlags;
    sortByOptions: SelectOption[];
}
