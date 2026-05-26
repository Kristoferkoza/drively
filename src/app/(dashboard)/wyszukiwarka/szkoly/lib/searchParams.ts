import { parseAsString } from 'nuqs/server';

import { createPaginationLoader } from '@/lib/pagination';

export const loadDrivingSchoolsSearchParams = createPaginationLoader({
    kategoria: parseAsString.withDefault(''),
    nazwa: parseAsString.withDefault(''),
    miasto: parseAsString.withDefault(''),
    sortowanie: parseAsString.withDefault('rating'),
});
