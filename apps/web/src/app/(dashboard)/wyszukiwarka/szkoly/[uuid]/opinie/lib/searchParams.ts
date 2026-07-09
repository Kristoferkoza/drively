import { parseAsString } from 'nuqs/server';

import { createPaginationLoader } from '@/lib/pagination';

export const loadPublicReviewListSearchParams = createPaginationLoader({
    szukaj: parseAsString.withDefault(''),
    ocena: parseAsString.withDefault(''),
    kategoria: parseAsString.withDefault(''),
    sortowanie: parseAsString.withDefault('date-desc'),
});
