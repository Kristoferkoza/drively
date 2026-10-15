import { createLoader, parseAsString } from 'nuqs/server';

/** The address is Polish and the API name English; this page is that boundary. */
export const authorityReportParsers = {
    naborOd: parseAsString.withDefault(''),
    naborDo: parseAsString.withDefault(''),
    // The annual report's year, passed as typed: the API clamps it or falls back to the year due.
    rok: parseAsString.withDefault(''),
};

export const loadAuthorityReportSearchParams = createLoader(
    authorityReportParsers,
);
