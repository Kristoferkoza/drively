import type { TransitionStartFunction } from 'react';

import { parseAsIndex, parseAsInteger, useQueryState } from 'nuqs';

import {
    DEFAULT_PAGE_SIZE,
    isValidPageSize,
    resolvePageSize,
} from '@/lib/pagination';
import { scrollResultsToTop } from '@/lib/scroll-results';

/**
 * Hook for managing pagination state with URL synchronization
 *
 * @param totalItems - Total count of items to paginate
 * @param pending flag defining whether there's a pending Transition (from useTransition hook)
 * @param startTransition function to mark updates as a Transition (from useTransition hook)
 */
export const usePagination = (
    totalItems: number,
    pending: boolean,
    startTransition: TransitionStartFunction,
) => {
    const [currentPage, setCurrentPage] = useQueryState(
        'strona',
        parseAsIndex.withDefault(0).withOptions({ shallow: false }),
    );

    const [pageSize, setPageSize] = useQueryState(
        'rozmiarStrony',
        parseAsInteger
            .withDefault(DEFAULT_PAGE_SIZE)
            .withOptions({ shallow: false }),
    );

    const resolvedPageSize = resolvePageSize(pageSize);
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
