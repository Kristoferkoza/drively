import { parseAsString } from 'nuqs/server';

// The learner's and the school's order lists filter by the same keys. Parsers
// come from `nuqs/server`, so both loaders read this without a client entry.
export const serviceOrderFilterParsers = {
    szukaj: parseAsString.withDefault(''),
    status: parseAsString.withDefault(''),
    realizacja: parseAsString.withDefault(''),
    typ: parseAsString.withDefault(''),
    sposob: parseAsString.withDefault(''),
};

// The purchase period, which only the school's list filters by.
export const serviceOrderPeriodParsers = {
    od: parseAsString.withDefault(''),
    do: parseAsString.withDefault(''),
};
