import { parseAsString } from 'nuqs/server';

import { createPaginationLoader } from '@/lib/pagination';

export const loadMyServiceOrdersSearchParams = createPaginationLoader({
    szukaj: parseAsString.withDefault(''),
    status: parseAsString.withDefault(''),
    realizacja: parseAsString.withDefault(''),
    typ: parseAsString.withDefault(''),
    sposob: parseAsString.withDefault(''),
});
