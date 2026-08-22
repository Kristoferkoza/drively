import type { SetValues, Values } from 'nuqs';
import { parseAsIndex, parseAsString } from 'nuqs/server';

import { createPaginationLoader } from '@/lib/pagination';

import type { SchoolSearchFilters } from './filter-types';

export const DEFAULT_SCHOOL_SEARCH_SORTING = 'rating';
export const DISTANCE_SCHOOL_SEARCH_SORTING = 'distance';

/**
 * What the search URL carries, defined once.
 *
 * The server loader used to repeat this map with `'rating'` spelled out instead
 * of the constant, so the two copies agreed only by coincidence. Parsers come
 * from `nuqs/server` so the loader can read this module without pulling a client
 * entry point into a server component.
 */
const schoolSearchFilterParsers = {
    nazwa: parseAsString.withDefault(''),
    kategoria: parseAsString.withDefault(''),
    trybKursu: parseAsString.withDefault(''),
    sortowanie: parseAsString.withDefault(DEFAULT_SCHOOL_SEARCH_SORTING),
    miasto: parseAsString.withDefault(''),
    szerokosc: parseAsString.withDefault(''),
    dlugosc: parseAsString.withDefault(''),
    promienKm: parseAsString.withDefault(''),
    cenaOd: parseAsString.withDefault(''),
    cenaDo: parseAsString.withDefault(''),
    raty: parseAsString.withDefault(''),
    minOcena: parseAsString.withDefault(''),
    minZdawalnosc: parseAsString.withDefault(''),
    minGodzinPraktyki: parseAsString.withDefault(''),
    tylkoZweryfikowane: parseAsString.withDefault(''),
    dostepneTeraz: parseAsString.withDefault(''),
    trybTeorii: parseAsString.withDefault(''),
    startDo: parseAsString.withDefault(''),
    weekend: parseAsString.withDefault(''),
} satisfies Record<keyof SchoolSearchFilters, unknown>;

/**
 * The filter parsers plus the page index the client owns. The server reads the
 * page through the shared pagination loader, so it is the only key that is not
 * part of the filter contract itself.
 */
export const schoolSearchQueryParsers = {
    ...schoolSearchFilterParsers,
    strona: parseAsIndex.withDefault(0),
};

export type SchoolSearchQueryState = Values<typeof schoolSearchQueryParsers>;
export type SetSchoolSearchQueryState = SetValues<
    typeof schoolSearchQueryParsers
>;
export type SchoolSearchQueryPatch = Partial<{
    [Key in keyof SchoolSearchQueryState]: SchoolSearchQueryState[Key] | null;
}>;

type SchoolSearchFilterKey = keyof SchoolSearchFilters;
type SchoolSearchBooleanFilterKey =
    'dostepneTeraz' | 'raty' | 'tylkoZweryfikowane' | 'weekend';

export const getSchoolSearchFilters = (
    queryState: SchoolSearchQueryState,
): SchoolSearchFilters => ({
    nazwa: queryState.nazwa,
    kategoria: queryState.kategoria,
    trybKursu: queryState.trybKursu,
    sortowanie: queryState.sortowanie,
    miasto: queryState.miasto,
    szerokosc: queryState.szerokosc,
    dlugosc: queryState.dlugosc,
    promienKm: queryState.promienKm,
    cenaOd: queryState.cenaOd,
    cenaDo: queryState.cenaDo,
    raty: queryState.raty,
    minOcena: queryState.minOcena,
    minZdawalnosc: queryState.minZdawalnosc,
    minGodzinPraktyki: queryState.minGodzinPraktyki,
    tylkoZweryfikowane: queryState.tylkoZweryfikowane,
    dostepneTeraz: queryState.dostepneTeraz,
    trybTeorii: queryState.trybTeorii,
    startDo: queryState.startDo,
    weekend: queryState.weekend,
});

export const updateSchoolSearchFilters = (
    setFilters: SetSchoolSearchQueryState,
    patch: SchoolSearchQueryPatch,
) => {
    void setFilters({ ...patch, strona: 0 });
};

const setFilterValue = (
    setFilters: SetSchoolSearchQueryState,
    key: SchoolSearchFilterKey,
    value: string | null,
    fallbackValue?: string,
) => {
    updateSchoolSearchFilters(setFilters, {
        [key]: value || fallbackValue || null,
    });
};

const setBooleanFilter = (
    setFilters: SetSchoolSearchQueryState,
    key: SchoolSearchBooleanFilterKey,
    checked: boolean,
) => {
    updateSchoolSearchFilters(setFilters, {
        [key]: checked ? 'true' : null,
    });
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

/**
 * The server-side loader for the same parsers, so a page component reads the
 * URL through the definition above instead of a second copy of it.
 */
export const loadSchoolSearchParams = createPaginationLoader(
    schoolSearchFilterParsers,
);
