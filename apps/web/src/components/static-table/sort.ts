import type { SelectOption } from '@/components/select';

import type { StaticTableColumnDef } from './columns';

export type SortDirection = 'asc' | 'desc';

// A column's order travels as `<sortKey>-desc` or `<sortKey>-asc`, the `sortBy` value the backend reads.
export const getSortDirection = (
    value: string,
    sortKey: string,
): SortDirection | null => {
    if (value === `${sortKey}-desc`) return 'desc';
    if (value === `${sortKey}-asc`) return 'asc';
    return null;
};

// Every sortable column holds an amount, a date or a count, so the first click puts the largest on top.
export const getNextSortValue = (value: string, sortKey: string): string =>
    value === `${sortKey}-desc` ? `${sortKey}-asc` : `${sortKey}-desc`;

// The same orders for the card layout, which has no header row to click.
export const getSortOptions = <TData>(
    columns: StaticTableColumnDef<TData>[],
): SelectOption[] =>
    columns.flatMap(({ header, sortKey }) =>
        sortKey && header
            ? [
                  { label: `${header}: malejąco`, value: `${sortKey}-desc` },
                  { label: `${header}: rosnąco`, value: `${sortKey}-asc` },
              ]
            : [],
    );
