import { createLoader, parseAsString, parseAsStringLiteral } from 'nuqs/server';

import { CATEGORY_VALUES } from '@/lib/category';

export const schoolDetailsSearchParams = {
    kategoria: parseAsStringLiteral(CATEGORY_VALUES),
    trybKursu: parseAsString,
};

export const loadSchoolDetailsSearchParams = createLoader(
    schoolDetailsSearchParams,
);
