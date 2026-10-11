import { parseAsString } from 'nuqs/server';

import { createPaginationLoader } from '@/lib/pagination';

export const loadSchoolDocumentsSearchParams = createPaginationLoader({
    szukaj: parseAsString.withDefault(''),
    kategoria: parseAsString.withDefault(''),
    typ: parseAsString.withDefault(''),
    status: parseAsString.withDefault(''),
    stan: parseAsString.withDefault(''),
});
