import type { QueryParams } from '@/server';

import type { SchoolSearchFilters } from './filter-types';

/**
 * The address bar is Polish, the API is English - this is the boundary where
 * the two meet (docs/development/language-convention.md, "The API contract").
 *
 * Renaming one side without the other fails silently: the backend reads a param
 * it does not know as None, skips that filter and answers with unfiltered
 * results instead of an error. Every EN name below is the camelCase of the
 * backend filter field that reads it (CourseOfferFilters, SchoolFilters in
 * apps/backend/apps/schools/selectors/public_search/filters.py); `courseMode`
 * is the exception, because that name predates this mapping.
 *
 * The city is not here: it needs the city index to decide between the exact
 * `citySlug` and the loose `city`, so it is resolved by `resolveCityFilter`
 * where that index is available.
 */
export const toSchoolSearchApiParams = (
    filters: SchoolSearchFilters,
): QueryParams => ({
    category: filters.kategoria,
    courseMode: filters.trybKursu,
    query: filters.nazwa,
    latitude: filters.szerokosc,
    longitude: filters.dlugosc,
    radiusKm: filters.promienKm,
    minPrice: filters.cenaOd,
    maxPrice: filters.cenaDo,
    installmentsAvailable: filters.raty,
    minRating: filters.minOcena,
    minPassRate: filters.minZdawalnosc,
    minPracticeHours: filters.minGodzinPraktyki,
    verifiedOnly: filters.tylkoZweryfikowane,
    availableNow: filters.dostepneTeraz,
    trybTeorii: filters.trybTeorii,
    startDo: filters.startDo,
    weekend: filters.weekend,
    sort: filters.sortowanie,
});
