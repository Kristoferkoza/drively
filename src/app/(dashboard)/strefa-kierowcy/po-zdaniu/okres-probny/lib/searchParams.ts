import { parseAsBoolean, parseAsString } from 'nuqs';

// Stan kalkulatora okresu probnego trzymany w URL (link do udostepnienia,
// przezywa odswiezenie). Strona nie potrzebuje loadera - wynik liczy sie
// wylacznie po stronie klienta.
export const probationCalculatorParams = {
    wydane: parseAsString.withDefault(''),
    b17: parseAsBoolean.withDefault(false),
    urodzony: parseAsString.withDefault(''),
};
