import { parseAsString } from 'nuqs/server';

import { createPaginationLoader } from '@/lib/pagination';

export const loadSchoolLessonsSearchParams = createPaginationLoader({
    szukaj: parseAsString.withDefault(''),
    termin: parseAsString.withDefault(''),
    kategoria: parseAsString.withDefault(''),
});

export const loadOutstandingDocsSearchParams = createPaginationLoader({
    instruktor: parseAsString,
    stan: parseAsString,
});
