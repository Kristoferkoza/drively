import type { ParserMap } from 'nuqs';
import type { SearchParams } from 'nuqs/server';
import { createLoader, parseAsIndex, parseAsInteger } from 'nuqs/server';

export const PAGE_SIZE_OPTIONS = [10, 20, 30] as const;
export const DEFAULT_PAGE_SIZE = PAGE_SIZE_OPTIONS[0];
export type PageSize = (typeof PAGE_SIZE_OPTIONS)[number];

/** Check if a number is a valid page size option */
export const isValidPageSize = (size: number): size is PageSize =>
    (PAGE_SIZE_OPTIONS as readonly number[]).includes(size);

/** Parsed pagination params with UI and API formats */
interface PaginationParams {
    page: number;
    pageSize: number;
    limit: number;
    offset: number;
    [key: string]: string | number;
}

/** Function type for pagination param loader */
type PaginationLoader = (
    searchParams: Promise<SearchParams>,
) => Promise<PaginationParams>;

/**
 * Creates a pagination param loader with support for optional additional parsers.
 * Automatically derives limit/offset values for API calls.
 *
 * @param parsers Additional param parsers
 * @returns Async function that extracts pagination params from search params
 */
export const createPaginationLoader = <Parsers extends ParserMap>(
    parsers?: Parsers,
): PaginationLoader => {
    const loader = createLoader({
        page: parseAsIndex.withDefault(0),
        pageSize: parseAsInteger.withDefault(DEFAULT_PAGE_SIZE),
        ...parsers,
    });

    return async (
        searchParams: Promise<SearchParams>,
    ): Promise<PaginationParams> => {
        const parsed = await loader(searchParams);
        return {
            ...parsed,
            limit: parsed.pageSize,
            offset: parsed.pageSize * parsed.page,
        };
    };
};

/** Loader for parsing basic pagination params */
export const loadPaginationParams = createPaginationLoader();
