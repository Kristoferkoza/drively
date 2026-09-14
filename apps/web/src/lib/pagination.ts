import type { ParserMap, inferParserType } from 'nuqs';
import type { SearchParams } from 'nuqs/server';
import { createLoader, parseAsIndex, parseAsInteger } from 'nuqs/server';
import { z } from 'zod';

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

/** The page every list endpoint answers with: the rows and how many there are in all. */
export const paginatedSchema = <Item extends z.ZodType>(itemSchema: Item) =>
    z.object({
        items: z.array(itemSchema),
        totalCount: z.number().int().min(0),
    });
