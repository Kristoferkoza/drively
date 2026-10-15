'use client';

import { SingleSelect, type SelectOption } from '@/components/select';

import { useTableSort, type TableSort } from './use-table-sort';

interface StaticTableSortSelectProps {
    /** From `getSortOptions` over the table's columns. */
    options: SelectOption[];
    sort: TableSort;
    className?: string;
}

// Below `md` the table is a card list with no header row, so its orders are picked here.
export const StaticTableSortSelect = ({
    options,
    sort,
    className,
}: StaticTableSortSelectProps) => {
    const [value, setValue] = useTableSort(sort);

    return (
        <SingleSelect
            label="Sortowanie"
            placeholder="Domyślna kolejność"
            options={options}
            value={value}
            onValueChange={setValue}
            showClearOption={!sort.defaultValue}
            containerClassName={className}
        />
    );
};
