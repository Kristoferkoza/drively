import {
    createLoader,
    parseAsInteger,
    parseAsString,
} from 'nuqs/server';

export const loadSchoolExamsSearchParams = createLoader({
    szukaj: parseAsString.withDefault(''),
    kategoria: parseAsString.withDefault(''),
    rodzaj: parseAsString.withDefault(''),
    typ: parseAsString.withDefault(''),
    status: parseAsString.withDefault(''),
    od: parseAsString.withDefault(''),
    do: parseAsString.withDefault(''),
    sortowanie: parseAsString.withDefault('date-asc'),
    limit: parseAsInteger.withDefault(20),
    offset: parseAsInteger.withDefault(0),
});
