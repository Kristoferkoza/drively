import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { SchoolSearchFilters } from '@/app/(dashboard)/wyszukiwarka/szkoly/lib/filterTypes';
import { toSchoolSearchApiParams } from '@/app/(dashboard)/wyszukiwarka/szkoly/lib/school-search-api-params';

// One sentinel per filter, so the assertion below shows which URL param landed
// on which API name instead of just "true !== false". Typing it as the full
// SchoolSearchFilters is deliberate: adding a filter breaks compilation here
// until the mapping is taught about it.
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
            city: 'from-miasto',
            latitude: 'from-szerokosc',
            longitude: 'from-dlugosc',
            radiusKm: 'from-promienKm',
            minPrice: 'from-cenaOd',
            maxPrice: 'from-cenaDo',
            installmentsAvailable: 'from-raty',
            minRating: 'from-minOcena',
            minPassRate: 'from-minZdawalnosc',
            minPracticeHours: 'from-minGodzinPraktyki',
            trybTeorii: 'from-trybTeorii',
            startDo: 'from-startDo',
            weekend: 'from-weekend',
            verifiedOnly: 'from-tylkoZweryfikowane',
            availableNow: 'from-dostepneTeraz',
            sort: 'from-sortowanie',
        });
    });

    it('carries every filter to the API, dropping none', () => {
        // A dropped filter is the failure this whole boundary exists to stop:
        // the backend reads a param it never got as None, skips that filter and
        // answers with unfiltered results rather than an error. Nothing else
        // catches it - the API params are untyped (QueryParams).
        const apiParams = toSchoolSearchApiParams(filters);
        const delivered = new Set(Object.values(apiParams));

        for (const urlParam of Object.keys(filters)) {
            assert.ok(
                delivered.has(`from-${urlParam}`),
                `URL filter "${urlParam}" never reaches the API`,
            );
        }
    });
});
