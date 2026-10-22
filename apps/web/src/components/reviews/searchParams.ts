import { parseAsString } from 'nuqs/server';

// The filters both review lists share; sorting only orders, and the panel adds `status`.
export const reviewFilterParsers = {
    szukaj: parseAsString.withDefault(''),
    ocena: parseAsString.withDefault(''),
    kategoria: parseAsString.withDefault(''),
};

export const REVIEW_FILTER_KEYS = Object.keys(reviewFilterParsers) as Array<
    keyof typeof reviewFilterParsers
>;

/** What a filtered empty list clears: every filter and the page, never the order. */
export const REVIEW_FILTERS_RESET = {
    ...Object.fromEntries(REVIEW_FILTER_KEYS.map((key) => [key, null])),
    strona: null,
};

export const reviewListParsers = {
    ...reviewFilterParsers,
    sortowanie: parseAsString.withDefault('date-desc'),
};
