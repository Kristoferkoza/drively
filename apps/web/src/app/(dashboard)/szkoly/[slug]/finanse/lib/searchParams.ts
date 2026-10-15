import { createLoader, parseAsString } from 'nuqs/server';

import { createPaginationLoader } from '@/lib/pagination';

export const loadSchoolFinancesSearchParams = createPaginationLoader({
    szukaj: parseAsString.withDefault(''),
    kategoria: parseAsString.withDefault(''),
    status: parseAsString.withDefault(''),
    od: parseAsString.withDefault(''),
    do: parseAsString.withDefault(''),
    sortowanie: parseAsString.withDefault(''),
});

// The payout period; no dates leaves the backend's default, the current month.
export const loadInstructorSettlementsSearchParams = createLoader({
    od: parseAsString.withDefault(''),
    do: parseAsString.withDefault(''),
});
