import { parseAsString } from 'nuqs/server';

import { createPaginationLoader } from '@/lib/pagination';

export const loadSchoolLessonsSearchParams = createPaginationLoader({
    szukaj: parseAsString.withDefault(''),
    termin: parseAsString.withDefault(''),
    kategoria: parseAsString.withDefault(''),
    // Set by the vehicle retirement dialog; only the upcoming list reads it.
    pojazd: parseAsString.withDefault(''),
    instruktor: parseAsString.withDefault(''),
    // Set by getSettlementLessonPath; only the settlement list reads it.
    jazda: parseAsString.withDefault(''),
});

export const loadOutstandingDocsSearchParams = createPaginationLoader({
    instruktor: parseAsString,
    stan: parseAsString,
});
