import { createPaginationLoader } from '@/lib/pagination';
import { parseAsString } from 'nuqs/server';

export const loadSchoolDocumentsSearchParams = createPaginationLoader({
    szukaj: parseAsString.withDefault(''),
    kategoria: parseAsString.withDefault(''),
    typ: parseAsString.withDefault(''),
    status: parseAsString.withDefault(''),
});
