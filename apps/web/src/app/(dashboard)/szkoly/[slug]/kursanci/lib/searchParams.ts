import { parseAsString } from 'nuqs/server';

import { createPaginationLoader } from '@/lib/pagination';

export const loadSchoolStudentsSearchParams = createPaginationLoader({
    szukaj: parseAsString.withDefault(''),
    kategoria: parseAsString.withDefault(''),
    status: parseAsString.withDefault(''),
    instruktor: parseAsString.withDefault(''),
    platnosc: parseAsString.withDefault(''),
    postep: parseAsString.withDefault(''),
    etap: parseAsString.withDefault(''),
    naleznosci: parseAsString.withDefault(''),
    sortowanie: parseAsString.withDefault('name-asc'),
});
