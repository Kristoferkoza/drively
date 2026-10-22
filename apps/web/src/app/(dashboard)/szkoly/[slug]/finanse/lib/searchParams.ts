import {
    createLoader,
    createSerializer,
    parseAsString,
    type inferParserType,
} from 'nuqs/server';

import { createPaginationLoader } from '@/lib/pagination';
import { schoolRoutes } from '@/lib/routes';

import type { SchoolFinanceParams } from './types';

// The payments filters: the page loads them, the list edits them, the export repeats them.
export const financeFilterParsers = {
    szukaj: parseAsString.withDefault(''),
    kategoria: parseAsString.withDefault(''),
    status: parseAsString.withDefault(''),
    od: parseAsString.withDefault(''),
    do: parseAsString.withDefault(''),
};

export const FINANCE_FILTER_KEYS = Object.keys(financeFilterParsers) as Array<
    keyof typeof financeFilterParsers
>;

const financeListParsers = {
    ...financeFilterParsers,
    sortowanie: parseAsString.withDefault(''),
};

type FinanceListQuery = inferParserType<typeof financeListParsers>;

export const loadSchoolFinancesSearchParams =
    createPaginationLoader(financeListParsers);

export const loadFinanceExportSearchParams = createLoader(financeListParsers);

const serializeFinanceListQuery = createSerializer(financeListParsers);

// The export repeats the list's filters and order; an empty value stays out of the address.
export const buildFinanceExportHref = (
    schoolSlug: string,
    query: FinanceListQuery,
) =>
    serializeFinanceListQuery(
        schoolRoutes.financesExport.format({ schoolSlug }),
        query,
    );

/** The address is Polish and the API names are English; this is that boundary. */
export const toFinanceApiParams = (
    query: FinanceListQuery,
): SchoolFinanceParams => ({
    search: query.szukaj,
    category: query.kategoria,
    status: query.status,
    dateFrom: query.od,
    dateTo: query.do,
    sortBy: query.sortowanie,
});

// The payout period; no dates leaves the backend's default, the current month.
export const loadInstructorSettlementsSearchParams = createLoader({
    od: parseAsString.withDefault(''),
    do: parseAsString.withDefault(''),
});
