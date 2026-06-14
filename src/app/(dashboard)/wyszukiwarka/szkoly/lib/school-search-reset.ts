import {
    DEFAULT_SCHOOL_SEARCH_SORTING,
    DISTANCE_SCHOOL_SEARCH_SORTING,
    type SchoolSearchQueryPatch,
} from './school-search-query-state';

const getSortAfterLocationReset = (sortowanie: string) => {
    return sortowanie === DISTANCE_SCHOOL_SEARCH_SORTING
        ? DEFAULT_SCHOOL_SEARCH_SORTING
        : sortowanie;
};

export const getLocationFilterResetPatch = (
    sortowanie: string,
): SchoolSearchQueryPatch => ({
    latitude: null,
    longitude: null,
    radiusKm: null,
    sortowanie: getSortAfterLocationReset(sortowanie),
    page: 0,
});

export const getSheetFiltersResetPatch = (
    sortowanie: string,
): SchoolSearchQueryPatch => ({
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
    sortowanie: getSortAfterLocationReset(sortowanie),
    page: 0,
});

export const getAllSchoolFiltersResetPatch = (): SchoolSearchQueryPatch => ({
    nazwa: null,
    kategoria: null,
    trybKursu: null,
    sortowanie: DEFAULT_SCHOOL_SEARCH_SORTING,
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
