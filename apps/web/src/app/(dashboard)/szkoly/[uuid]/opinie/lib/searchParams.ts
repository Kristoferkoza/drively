import { parseAsString } from 'nuqs/server';

import { createPaginationLoader } from '@/lib/pagination';

export const loadReviewListSearchParams = createPaginationLoader({
    szukaj: parseAsString.withDefault(''),
    status: parseAsString.withDefault(''),
    ocena: parseAsString.withDefault(''),
    kategoria: parseAsString.withDefault(''),
    sortowanie: parseAsString.withDefault('date-desc'),
});
