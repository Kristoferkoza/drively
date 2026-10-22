import type { SchoolSearchFilters } from './filter-types';
import {
    DEFAULT_SCHOOL_SEARCH_SORTING,
    DISTANCE_SCHOOL_SEARCH_SORTING,
    type SchoolSearchQueryPatch,
} from './searchParams';

// The filters behind the advanced sheet, which its reset clears.
export const SHEET_FILTER_KEYS = [
    'miasto',
    'szerokosc',
    'dlugosc',
    'promienKm',
    'cenaOd',
    'cenaDo',
    'raty',
    'minOcena',
    'minZdawalnosc',
    'minGodzinPraktyki',
    'tylkoZweryfikowane',
    'dostepneTeraz',
    'trybTeorii',
    'startDo',
    'weekend',
] as const satisfies readonly (keyof SchoolSearchFilters)[];

const clearFilters = (
    keys: readonly (keyof SchoolSearchFilters)[],
): SchoolSearchQueryPatch => Object.fromEntries(keys.map((key) => [key, null]));

const getSortAfterLocationReset = (sortowanie: string) => {
    return sortowanie === DISTANCE_SCHOOL_SEARCH_SORTING
        ? DEFAULT_SCHOOL_SEARCH_SORTING
        : sortowanie;
};

export const getLocationFilterResetPatch = (
    sortowanie: string,
): SchoolSearchQueryPatch => ({
    szerokosc: null,
    dlugosc: null,
    promienKm: null,
    sortowanie: getSortAfterLocationReset(sortowanie),
    strona: 0,
});

export const getSheetFiltersResetPatch = (
    sortowanie: string,
): SchoolSearchQueryPatch => ({
    ...clearFilters(SHEET_FILTER_KEYS),
    sortowanie: getSortAfterLocationReset(sortowanie),
    strona: 0,
});

export const getAllSchoolFiltersResetPatch = (): SchoolSearchQueryPatch => ({
    ...clearFilters(['nazwa', 'kategoria', 'trybKursu', ...SHEET_FILTER_KEYS]),
    sortowanie: DEFAULT_SCHOOL_SEARCH_SORTING,
    strona: 0,
});
