import type { SelectOption } from '@/components/select';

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
}

export interface SchoolSearchFlags {
    hasAvailableNowFilter: boolean;
    hasInstallmentsFilter: boolean;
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
    setInstallments: (checked: boolean) => void;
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
