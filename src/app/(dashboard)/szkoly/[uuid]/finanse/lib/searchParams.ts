import { createLoader, parseAsString } from 'nuqs/server';

export const loadSchoolFinancesSearchParams = createLoader({
    szukaj: parseAsString.withDefault(''),
    kategoria: parseAsString.withDefault(''),
    status: parseAsString.withDefault(''),
    od: parseAsString.withDefault(''),
    do: parseAsString.withDefault(''),
});
