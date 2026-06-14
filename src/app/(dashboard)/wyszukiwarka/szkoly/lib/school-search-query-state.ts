import { parseAsIndex, parseAsString, type SetValues, type Values } from 'nuqs';

import type { SchoolSearchFilters } from './filterTypes';

export const DEFAULT_SCHOOL_SEARCH_SORTING = 'rating';
export const DISTANCE_SCHOOL_SEARCH_SORTING = 'distance';

export const schoolSearchQueryParsers = {
    nazwa: parseAsString.withDefault(''),
    kategoria: parseAsString.withDefault(''),
    trybKursu: parseAsString.withDefault(''),
    sortowanie: parseAsString.withDefault(DEFAULT_SCHOOL_SEARCH_SORTING),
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
} satisfies Record<keyof SchoolSearchFilters | 'page', unknown>;

export type SchoolSearchQueryState = Values<typeof schoolSearchQueryParsers>;
export type SetSchoolSearchQueryState = SetValues<
    typeof schoolSearchQueryParsers
>;
export type SchoolSearchQueryPatch = Partial<{
    [Key in keyof SchoolSearchQueryState]: SchoolSearchQueryState[Key] | null;
}>;

type SchoolSearchFilterKey = keyof SchoolSearchFilters;
type SchoolSearchBooleanFilterKey =
    | 'dostepneTeraz'
    | 'raty'
    | 'tylkoZweryfikowane';

export const getSchoolSearchFilters = (
    queryState: SchoolSearchQueryState,
): SchoolSearchFilters => ({
    nazwa: queryState.nazwa,
    kategoria: queryState.kategoria,
    trybKursu: queryState.trybKursu,
    sortowanie: queryState.sortowanie,
    miasto: queryState.miasto,
    latitude: queryState.latitude,
    longitude: queryState.longitude,
    radiusKm: queryState.radiusKm,
    cenaOd: queryState.cenaOd,
    cenaDo: queryState.cenaDo,
    raty: queryState.raty,
    minOcena: queryState.minOcena,
    minZdawalnosc: queryState.minZdawalnosc,
    minGodzinPraktyki: queryState.minGodzinPraktyki,
    tylkoZweryfikowane: queryState.tylkoZweryfikowane,
    dostepneTeraz: queryState.dostepneTeraz,
});

export const updateSchoolSearchFilters = (
    setFilters: SetSchoolSearchQueryState,
    patch: SchoolSearchQueryPatch,
) => {
    void setFilters({ ...patch, page: 0 });
};

export const setFilterValue = (
    setFilters: SetSchoolSearchQueryState,
    key: SchoolSearchFilterKey,
    value: string | null,
    fallbackValue?: string,
) => {
    updateSchoolSearchFilters(setFilters, {
        [key]: value || fallbackValue || null,
    } as SchoolSearchQueryPatch);
};

export const setBooleanFilter = (
    setFilters: SetSchoolSearchQueryState,
    key: SchoolSearchBooleanFilterKey,
    checked: boolean,
) => {
    updateSchoolSearchFilters(setFilters, {
        [key]: checked ? 'true' : null,
    } as SchoolSearchQueryPatch);
};

export const createStringFilterSetter = (
    setFilters: SetSchoolSearchQueryState,
    key: SchoolSearchFilterKey,
    fallbackValue?: string,
) => {
    return (value: string | null) => {
        setFilterValue(setFilters, key, value, fallbackValue);
    };
};

export const createBooleanFilterSetter = (
    setFilters: SetSchoolSearchQueryState,
    key: SchoolSearchBooleanFilterKey,
) => {
    return (checked: boolean) => {
        setBooleanFilter(setFilters, key, checked);
    };
};
