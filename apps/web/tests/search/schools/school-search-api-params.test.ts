import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { toSchoolSearchApiParams } from '@/components/school-search/api-params';
import { resolveCityFilter } from '@/components/school-search/city-filter';
import type { SchoolSearchFilters } from '@/components/school-search/filter-types';

// One sentinel per filter shows which URL param landed on which API name; the full
// SchoolSearchFilters type makes a new filter break compilation until it is mapped.
const filters: SchoolSearchFilters = {
    nazwa: 'from-nazwa',
    kategoria: 'from-kategoria',
    trybKursu: 'from-trybKursu',
    sortowanie: 'from-sortowanie',
    miasto: 'from-miasto',
    szerokosc: 'from-szerokosc',
    dlugosc: 'from-dlugosc',
    promienKm: 'from-promienKm',
    cenaOd: 'from-cenaOd',
    cenaDo: 'from-cenaDo',
    raty: 'from-raty',
    minOcena: 'from-minOcena',
    minZdawalnosc: 'from-minZdawalnosc',
    minGodzinPraktyki: 'from-minGodzinPraktyki',
    tylkoZweryfikowane: 'from-tylkoZweryfikowane',
    dostepneTeraz: 'from-dostepneTeraz',
    trybTeorii: 'from-trybTeorii',
    startDo: 'from-startDo',
    weekend: 'from-weekend',
};

describe('toSchoolSearchApiParams', () => {
    it('maps every Polish URL filter onto the English name the backend reads', () => {
        assert.deepEqual(toSchoolSearchApiParams(filters), {
            category: 'from-kategoria',
            courseMode: 'from-trybKursu',
            query: 'from-nazwa',
            latitude: 'from-szerokosc',
            longitude: 'from-dlugosc',
            radiusKm: 'from-promienKm',
            minPrice: 'from-cenaOd',
            maxPrice: 'from-cenaDo',
            installmentsAvailable: 'from-raty',
            minRating: 'from-minOcena',
            minPassRate: 'from-minZdawalnosc',
            minPracticeHours: 'from-minGodzinPraktyki',
            theoryMode: 'from-trybTeorii',
            startsBefore: 'from-startDo',
            weekend: 'from-weekend',
            verifiedOnly: 'from-tylkoZweryfikowane',
            availableNow: 'from-dostepneTeraz',
            sort: 'from-sortowanie',
        });
    });

    it('carries every filter to the API, dropping none', () => {
        // The backend reads a missing param as None and silently skips that filter, and the API
        // params are untyped. The city goes through its own resolver (it needs the city index),
        // so the guard covers both mappers.
        const apiParams = {
            ...toSchoolSearchApiParams(filters),
            ...resolveCityFilter(filters.miasto, []),
        };
        const delivered = new Set(Object.values(apiParams));

        for (const urlParam of Object.keys(filters)) {
            assert.ok(
                delivered.has(`from-${urlParam}`),
                `URL filter "${urlParam}" never reaches the API`,
            );
        }
    });
});
