import type { QueryParams } from '@/server';

import type { SchoolSearchFilters } from './filter-types';

// The address bar is Polish, the API is English, and this is where the two
// meet. Renaming one side without the other fails silently: the backend reads
// an unknown param as None and answers unfiltered. Every EN name below is the
// camelCase of the backend filter field, except `courseMode`, which predates
// this mapping. The city is resolved by `resolveCityFilter`, which has the index.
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
