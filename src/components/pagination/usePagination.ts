import type { TransitionStartFunction } from 'react';

import { parseAsIndex, parseAsInteger, useQueryState } from 'nuqs';

import { isValidPageSize } from '@/lib/pagination';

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
        'page',
        parseAsIndex.withDefault(0).withOptions({ shallow: false }),
    );

    const [pageSize, setPageSize] = useQueryState(
        'pageSize',
        parseAsInteger.withDefault(10).withOptions({ shallow: false }),
    );

    const totalPages = Math.ceil(totalItems / pageSize);
    const fromIndex = totalItems === 0 ? 0 : currentPage * pageSize + 1;
    const toIndex = Math.min((currentPage + 1) * pageSize, totalItems);

    const setPage = (value: number | ((old: number) => number)) => {
        if (pending) return;
        startTransition(() => {
            setCurrentPage(value);
        });
    };

    const toFirstPage = () => setPage(0);
    const toLastPage = () => setPage(totalPages - 1);
    const toPrevPage = () => setPage((p) => Math.max(0, p - 1));
    const toNextPage = () => setPage((p) => Math.min(totalPages - 1, p + 1));

    const changePageSize = (value: string) => {
        const size = parseInt(value);
        if (!isValidPageSize(size)) return;

        startTransition(() => {
            setPageSize(size);
            setCurrentPage(0);
        });
    };

    return {
        currentPage,
        pageSize,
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
