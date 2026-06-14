import { parseAsString } from 'nuqs/server';

import { createPaginationLoader } from '@/lib/pagination';

export const loadDrivingSchoolsSearchParams = createPaginationLoader({
    kategoria: parseAsString.withDefault(''),
    trybKursu: parseAsString.withDefault(''),
    nazwa: parseAsString.withDefault(''),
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
    sortowanie: parseAsString.withDefault('rating'),
});
