import type { TransitionStartFunction } from 'react';

import { parseAsIndex, parseAsInteger, useQueryState } from 'nuqs';

import {
    DEFAULT_PAGE_SIZE,
    isValidPageSize,
    resolvePageSize,
    type PageSize,
} from '@/lib/pagination';
import { scrollResultsToTop } from '@/lib/scroll-results';

export const usePagination = (
    totalItems: number,
    pending: boolean,
    startTransition: TransitionStartFunction,
    defaultPageSize: PageSize = DEFAULT_PAGE_SIZE,
) => {
    const [currentPage, setCurrentPage] = useQueryState(
        'strona',
        parseAsIndex.withDefault(0).withOptions({ shallow: false }),
    );

    const [pageSize, setPageSize] = useQueryState(
        'rozmiarStrony',
        parseAsInteger
            .withDefault(defaultPageSize)
            .withOptions({ shallow: false }),
    );

    const resolvedPageSize = resolvePageSize(pageSize, defaultPageSize);
    const resolvedCurrentPage = Math.max(currentPage, 0);
    const totalPages = Math.ceil(totalItems / resolvedPageSize);
    const fromIndex =
        totalItems === 0 ? 0 : resolvedCurrentPage * resolvedPageSize + 1;
    const toIndex = Math.min(
        (resolvedCurrentPage + 1) * resolvedPageSize,
        totalItems,
    );

    const setPage = (value: number | ((old: number) => number)) => {
        if (pending) return;
        startTransition(() => {
            void setCurrentPage(value);
        });
        scrollResultsToTop();
    };

    const toFirstPage = () => setPage(0);
    const toLastPage = () => setPage(totalPages - 1);
    const toPrevPage = () => setPage((p) => Math.max(0, p - 1));
    const toNextPage = () => setPage((p) => Math.min(totalPages - 1, p + 1));

    const changePageSize = (value: string) => {
        const size = parseInt(value, 10);
        if (!isValidPageSize(size)) return;

        startTransition(() => {
            void setPageSize(size);
            void setCurrentPage(0);
        });
        scrollResultsToTop();
    };

    return {
        currentPage: resolvedCurrentPage,
        pageSize: resolvedPageSize,
        totalPages,
        fromIndex,
        toIndex,
        toFirstPage,
        toLastPage,
        toPrevPage,
        toNextPage,
        changePageSize,
    };
};
