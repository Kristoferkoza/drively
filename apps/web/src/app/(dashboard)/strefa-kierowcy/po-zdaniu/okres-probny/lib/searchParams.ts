import { parseAsBoolean, parseAsString } from 'nuqs';

// Probation-period calculator state kept in the URL (shareable link, survives
// a refresh). The page needs no loader - the result is computed exclusively
// on the client side.
export const probationCalculatorParams = {
    wydane: parseAsString.withDefault(''),
    tymczasowe: parseAsBoolean.withDefault(false),
    b17: parseAsBoolean.withDefault(false),
    urodzony: parseAsString.withDefault(''),
};
