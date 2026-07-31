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
    szerokosc: null,
    dlugosc: null,
    promienKm: null,
    sortowanie: getSortAfterLocationReset(sortowanie),
    strona: 0,
});

export const getSheetFiltersResetPatch = (
    sortowanie: string,
): SchoolSearchQueryPatch => ({
    miasto: null,
    szerokosc: null,
    dlugosc: null,
    promienKm: null,
    cenaOd: null,
    cenaDo: null,
    raty: null,
    minOcena: null,
    minZdawalnosc: null,
    minGodzinPraktyki: null,
    tylkoZweryfikowane: null,
    dostepneTeraz: null,
    trybTeorii: null,
    startDo: null,
    weekend: null,
    sortowanie: getSortAfterLocationReset(sortowanie),
    strona: 0,
});

export const getAllSchoolFiltersResetPatch = (): SchoolSearchQueryPatch => ({
    nazwa: null,
    kategoria: null,
    trybKursu: null,
    sortowanie: DEFAULT_SCHOOL_SEARCH_SORTING,
    miasto: null,
    szerokosc: null,
    dlugosc: null,
    promienKm: null,
    cenaOd: null,
    cenaDo: null,
    raty: null,
    minOcena: null,
    minZdawalnosc: null,
    minGodzinPraktyki: null,
    tylkoZweryfikowane: null,
    dostepneTeraz: null,
    trybTeorii: null,
    startDo: null,
    weekend: null,
    strona: 0,
});
