import { parseAsString } from 'nuqs/server';

import { createPaginationLoader } from '@/lib/pagination';

export const loadDrivingSchoolsSearchParams = createPaginationLoader({
    kategoria: parseAsString.withDefault(''),
    trybKursu: parseAsString.withDefault(''),
    nazwa: parseAsString.withDefault(''),
    miasto: parseAsString.withDefault(''),
    szerokosc: parseAsString.withDefault(''),
    dlugosc: parseAsString.withDefault(''),
    promienKm: parseAsString.withDefault(''),
    cenaOd: parseAsString.withDefault(''),
    cenaDo: parseAsString.withDefault(''),
    raty: parseAsString.withDefault(''),
    trybTeorii: parseAsString.withDefault(''),
    startDo: parseAsString.withDefault(''),
    weekend: parseAsString.withDefault(''),
    minOcena: parseAsString.withDefault(''),
    minZdawalnosc: parseAsString.withDefault(''),
    minGodzinPraktyki: parseAsString.withDefault(''),
    tylkoZweryfikowane: parseAsString.withDefault(''),
    dostepneTeraz: parseAsString.withDefault(''),
    sortowanie: parseAsString.withDefault('rating'),
});
