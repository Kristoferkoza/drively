'use client';

import { useId } from 'react';
import type { TransitionStartFunction } from 'react';

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

import { cn } from '@/lib/cn';
import { PAGE_SIZE_OPTIONS } from '@/lib/pagination';

import { PaginationNavigation } from './PaginationNavigation';
import { usePagination } from './usePagination';

interface PaginationProps {
    totalItems: number;
    pending: boolean;
    startTransition: TransitionStartFunction;
}

/**
 * Pagination component with URL synchronization via nuqs.
 * Sets `page` and `pageSize` query params based on pagination state.
 *
 * @param totalItems total count of items to paginate
 * @param pending flag defining whether there's a pending Transition (from useTransition hook)
 * @param startTransition function to mark updates as a Transition (from useTransition hook)
 */
export const Pagination = ({
    totalItems,
    pending,
    startTransition,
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
    } = usePagination(totalItems, pending, startTransition);

    const selectTriggerId = useId();

    if (!totalItems) return null;

    return (
        <div
            className={cn(
                'ml-auto flex w-fit items-center gap-6 pt-3 transition-opacity',
                pending && 'pointer-events-none opacity-50 select-none',
            )}
        >
            {/* Page Size Select */}
            <div className="flex items-center gap-2">
                <label htmlFor={selectTriggerId}>Elementów na stronie:</label>
                <Select
                    value={pageSize?.toString()}
                    onValueChange={changePageSize}
                >
                    <SelectTrigger
                        id={selectTriggerId}
                        size="sm"
                        aria-description="Wybierz liczbę elementów wyświetlanych w tabelce"
                    >
                        <SelectValue>{pageSize}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                        {PAGE_SIZE_OPTIONS.map((value) => (
                            <SelectItem key={value} value={value.toString()}>
                                {value}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            {/* State Info */}
            <span>
                {fromIndex}-{toIndex} z {totalItems}
            </span>

            {/* Navigation */}
            <PaginationNavigation
                currentPage={currentPage}
                totalPages={totalPages}
                toFirstPage={toFirstPage}
                toLastPage={toLastPage}
                toPrevPage={toPrevPage}
                toNextPage={toNextPage}
            />

            {/* ARIA Live Region */}
            <div
                className="sr-only"
                role="status"
                aria-live="polite"
                aria-atomic="true"
            >
                Strona {currentPage + 1} z ${totalPages}, wyświetlane elementy{' '}
                {fromIndex}-{toIndex} z {totalItems}
            </div>
        </div>
    );
};
