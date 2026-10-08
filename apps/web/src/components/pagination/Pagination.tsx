'use client';

import { useId } from 'react';
import type { TransitionStartFunction } from 'react';

import { cn } from '@/lib/cn';
import type { PageSize } from '@/lib/pagination';

import { PaginationNavigation } from './PaginationNavigation';
import { PaginationSelect } from './PaginationSelect';
import { usePagination } from './use-pagination';

interface PaginationProps {
    totalItems: number;
    pending: boolean;
    startTransition: TransitionStartFunction;
    /** The list's size when the address names none; the server query must use the same. */
    defaultPageSize?: PageSize;
}

// Sets the `page` and `pageSize` query params through nuqs. `pending` and
// `startTransition` come from the caller's `useTransition`, so the list being
// paginated decides what a pending page change looks like.
export const Pagination = ({
    totalItems,
    pending,
    startTransition,
    defaultPageSize,
}: PaginationProps) => {
    const {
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
    } = usePagination(totalItems, pending, startTransition, defaultPageSize);

    const selectTriggerId = useId();

    if (!totalItems) return null;

    return (
        <div
            className={cn(
                'ml-auto flex w-fit flex-wrap items-center justify-end gap-x-4 gap-y-2 pt-3 transition-opacity',
                pending && 'pointer-events-none opacity-50 select-none',
            )}
        >
            <PaginationSelect
                id={selectTriggerId}
                pageSize={pageSize}
                onValueChange={changePageSize}
            />

            <span className="whitespace-nowrap">
                {fromIndex}-{toIndex} z {totalItems}
            </span>

            <PaginationNavigation
                currentPage={currentPage}
                totalPages={totalPages}
                toFirstPage={toFirstPage}
                toLastPage={toLastPage}
                toPrevPage={toPrevPage}
                toNextPage={toNextPage}
            />

            <div
                className="sr-only"
                role="status"
                aria-live="polite"
                aria-atomic="true"
            >
                Strona {currentPage + 1} z {totalPages}, wyświetlane elementy{' '}
                {fromIndex}-{toIndex} z {totalItems}
            </div>
        </div>
    );
};
