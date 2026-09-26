'use client';

import {
    useTransition,
    type ReactNode,
    type TransitionStartFunction,
} from 'react';

import { Pagination } from '@/components/pagination';
import { StaticTable } from '@/components/static-table';
import type { StaticTableProps } from '@/components/static-table/StaticTable';

interface FilteredListProps<TData> {
    /** The filters, which change the URL inside the list's transition. */
    filters: (startTransition: TransitionStartFunction) => ReactNode;
    rows: TData[];
    columns: StaticTableProps<TData>['columns'];
    getRowKey: (row: TData) => string;
    totalCount: number;
    /** Shown instead of the table; its words are the caller's, per reader. */
    empty: ReactNode;
}

// A server-paginated table: a filter or a page changes the URL in one
// transition, and the table is disabled until the new rows arrive.
export const FilteredList = <TData,>({
    filters,
    rows,
    columns,
    getRowKey,
    totalCount,
    empty,
}: FilteredListProps<TData>) => {
    const [pending, startTransition] = useTransition();

    return (
        <div className="space-y-4">
            {filters(startTransition)}

            {rows.length === 0 ? (
                empty
            ) : (
                <>
                    <StaticTable
                        data={rows}
                        columns={columns}
                        getRowKey={getRowKey}
                        disabled={pending}
                    />

                    <Pagination
                        totalItems={totalCount}
                        pending={pending}
                        startTransition={startTransition}
                    />
                </>
            )}
        </div>
    );
};
