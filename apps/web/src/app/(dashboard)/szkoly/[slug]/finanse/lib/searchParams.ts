import { parseAsString } from 'nuqs/server';

import { createPaginationLoader } from '@/lib/pagination';

export const loadSchoolFinancesSearchParams = createPaginationLoader({
    szukaj: parseAsString.withDefault(''),
    kategoria: parseAsString.withDefault(''),
    status: parseAsString.withDefault(''),
    od: parseAsString.withDefault(''),
    do: parseAsString.withDefault(''),
});
