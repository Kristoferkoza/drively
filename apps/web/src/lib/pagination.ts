import type { ParserMap, inferParserType } from 'nuqs';
import type { SearchParams } from 'nuqs/server';
import { createLoader, parseAsIndex, parseAsInteger } from 'nuqs/server';

export const PAGE_SIZE_OPTIONS = [10, 20, 30] as const;
export const DEFAULT_PAGE_SIZE = PAGE_SIZE_OPTIONS[0];
export type PageSize = (typeof PAGE_SIZE_OPTIONS)[number];

/** Check if a number is a valid page size option */
export const isValidPageSize = (size: number): size is PageSize =>
    (PAGE_SIZE_OPTIONS as readonly number[]).includes(size);

/** Normalize user-controlled page size values to one of the supported options. */
export const resolvePageSize = (size: number): PageSize =>
    isValidPageSize(size) ? size : DEFAULT_PAGE_SIZE;

interface PaginationFields {
    strona: number;
    rozmiarStrony: number;
    limit: number;
    offset: number;
}

/**
 * Creates a pagination param loader with support for optional additional parsers.
 * Automatically derives limit/offset values for API calls.
 *
 * @param parsers Additional param parsers
 * @returns Async function that extracts pagination params from search params
 */
export const createPaginationLoader = <Parsers extends ParserMap>(
    parsers?: Parsers,
) => {
    const loader = createLoader({
        strona: parseAsIndex.withDefault(0),
        rozmiarStrony: parseAsInteger.withDefault(DEFAULT_PAGE_SIZE),
        ...parsers,
    });

    return async (
        searchParams: Promise<SearchParams>,
    ): Promise<PaginationFields & inferParserType<Parsers>> => {
        const parsed = await loader(searchParams);
        const { strona, rozmiarStrony } = parsed as PaginationFields;
        const resolvedPage = Math.max(strona, 0);
        const resolvedPageSize = resolvePageSize(rozmiarStrony);

        return {
            ...parsed,
            strona: resolvedPage,
            rozmiarStrony: resolvedPageSize,
            limit: resolvedPageSize,
            offset: resolvedPageSize * resolvedPage,
        } as PaginationFields & inferParserType<Parsers>;
    };
};

/** Loader for parsing basic pagination params */
export const loadPaginationParams = createPaginationLoader();
