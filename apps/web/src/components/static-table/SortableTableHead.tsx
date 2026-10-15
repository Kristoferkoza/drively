'use client';

import type { ReactNode } from 'react';

import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';

import { TableHead } from '@/components/ui/table';

import { cn } from '@/lib/cn';
import { safeGet } from '@/utils/safe-get';

import { getNextSortValue, getSortDirection, type SortDirection } from './sort';
import { useTableSort, type TableSort } from './use-table-sort';

const ARIA_SORT: Record<SortDirection, 'ascending' | 'descending'> = {
    asc: 'ascending',
    desc: 'descending',
};

const SORT_ICONS: Record<SortDirection, ReactNode> = {
    asc: <ArrowUp aria-hidden className="size-3.5" />,
    desc: <ArrowDown aria-hidden className="size-3.5" />,
};

interface SortableTableHeadProps {
    header: string;
    sortKey: string;
    sort: TableSort;
    className?: string;
}

export const SortableTableHead = ({
    header,
    sortKey,
    sort,
    className,
}: SortableTableHeadProps) => {
    const [value, setValue] = useTableSort(sort);
    const direction = getSortDirection(value, sortKey);

    return (
        <TableHead
            className={className}
            aria-sort={safeGet(ARIA_SORT, direction) ?? undefined}
        >
            {/* The arrow hangs in the cell's 16px left padding (`px-4`), so the header is no
                wider than a plain one and its text lines up with the figures below. */}
            <button
                type="button"
                onClick={() => setValue(getNextSortValue(value, sortKey))}
                className={cn(
                    'focus-visible:focus-ring hover:text-foreground -ml-4 inline-flex items-center gap-0.5 rounded-sm uppercase',
                    direction && 'text-foreground',
                )}
            >
                {safeGet(SORT_ICONS, direction) ?? (
                    <ArrowUpDown aria-hidden className="size-3.5 opacity-50" />
                )}
                {header}
            </button>
        </TableHead>
    );
};
