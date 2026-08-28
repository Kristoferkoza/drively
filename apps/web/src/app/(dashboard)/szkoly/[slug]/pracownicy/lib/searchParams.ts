import { parseAsString } from 'nuqs/server';

import { createPaginationLoader } from '@/lib/pagination';

export const loadStaffListSearchParams = createPaginationLoader({
    szukaj: parseAsString.withDefault(''),
    zakres: parseAsString.withDefault(''),
    sortowanie: parseAsString.withDefault('name-asc'),
    status: parseAsString.withDefault(''),
    dostep: parseAsString.withDefault(''),
});
