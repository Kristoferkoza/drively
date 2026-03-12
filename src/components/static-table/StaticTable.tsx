import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';

import { cn } from '@/lib/cn';

import {
    isAccessorFnColumn,
    isAccessorKeyColumn,
    isStaticColumn,
    type ColumnDef,
    type ColumnWidth,
    type StickyPosition,
} from './columns';

export interface StaticTableProps<TData> {
    /** Array of data to render in table rows */
    data: TData[];
    /** Column definitions */
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    columns: ColumnDef<TData, any>[];
    /** Function to generate unique keys for rows */
    getRowKey?: (row: TData) => React.Key;
    /** Extra classes for a row based on its data */
    getRowClassName?: (row: TData) => string | undefined;
    /** Extra attributes for a row based on its data */
    getRowAttributes?: (row: TData) => Record<string, string | undefined>;
    /** Disables table interactions and applies visual disabled state */
    disabled?: boolean;
    /** Optional className overrides */
    classNames?: {
        table?: string;
        row?: string;
        header?: string;
        cell?: string;
    };
}

const getCellData = <TData, TValue>(
    column: ColumnDef<TData, TValue>,
    row: TData,
): React.ReactNode => {
    if (isAccessorKeyColumn(column)) {
        const value = row[column.accessorKey] as TValue;
        return column.cell?.(row, value) ?? (value as React.ReactNode);
    }

    if (isAccessorFnColumn(column)) {
        const value = column.accessorFn(row);
        return column.cell?.(row, value) ?? (value as React.ReactNode);
    }

    if (isStaticColumn(column)) {
        return column.cell(row, undefined);
    }

    // shouldn't ever happen
    return null;
};

const getWidthClassName = (width: ColumnWidth = 'auto'): string | undefined => {
    if (width === 'fit') return 'w-[1%] whitespace-nowrap';
    if (width === 'full') return 'w-full';
};

const getStickyClassName = (
    variant: 'head' | 'cell',
    sticky?: StickyPosition,
): string | undefined => {
    if (!sticky) return undefined;

    return cn(
        'sticky',
        variant === 'head' ? 'z-20' : 'z-10',
        sticky === 'left'
            ? [
                  'left-0 shadow-[4px_0_6px_-4px_rgb(15_23_42_/_0.12)]',
                  'after:pointer-events-none after:absolute after:top-0 after:right-[-16px] after:h-full after:w-4 after:bg-inherit after:content-[""]',
                  'after:[mask-image:linear-gradient(to_right,black,transparent)]',
              ]
            : [
                  'right-0 shadow-[-4px_0_6px_-4px_rgb(15_23_42_/_0.12)]',
                  'after:pointer-events-none after:absolute after:top-0 after:left-[-16px] after:h-full after:w-4 after:bg-inherit after:content-[""]',
                  'after:[mask-image:linear-gradient(to_left,black,transparent)]',
              ],
    );
};

const StaticTableBody = <TData,>({
    data,
    columns,
    getRowKey,
    getRowClassName,
    getRowAttributes,
    classNames,
}: StaticTableProps<TData>) => {
    if (!data.length) {
        return (
            <TableRow className={classNames?.row}>
                <TableCell
                    colSpan={columns.length}
                    className={cn(classNames?.cell, 'text-center')}
                >
                    Brak wyników.
                </TableCell>
            </TableRow>
        );
    }

    return data.map((row, rowIdx) => {
        const rowKey = getRowKey?.(row) ?? rowIdx;
        const rowClassName = cn(classNames?.row, getRowClassName?.(row));
        const rowAttributes = getRowAttributes?.(row);

        return (
            <TableRow key={rowKey} className={rowClassName} {...rowAttributes}>
                {columns.map((col, colIdx) => {
                    const cellClassName = cn(
                        classNames?.cell,
                        getWidthClassName(col.width),
                        getStickyClassName('cell', col.sticky),
                        col.cellClassName,
                    );

                    return (
                        <TableCell key={colIdx} className={cellClassName}>
                            {getCellData(col, row)}
                        </TableCell>
                    );
                })}
            </TableRow>
        );
    });
};

/**
 * A static table component designed for React Server Components.
 * Rendered entirely on the server.
 *
 * Supports:
 * - Accessor key columns (direct property access)
 * - Accessor function columns (computed values)
 * - Static columns (custom rendering)
 *
 * @example
 * <StaticTable
 *   data={users}
 *   columns={[
 *     createColumn({ accessorKey: 'name', header: 'Imię', cellClassName: 'font-bold' }),
 *     createColumn({ accessorFn: (user) => user.email, header: 'E-mail' }),
 *     createColumn({ cell: (user) => <Button>Edytuj</Button>, width: 'fit' })
 *   ]}
 *   getRowKey={(user) => user.id}
 * />
 */
export const StaticTable = <TData,>({
    data,
    columns,
    getRowKey,
    getRowClassName,
    getRowAttributes,
    disabled,
    classNames,
}: StaticTableProps<TData>) => (
    <Table
        className={cn(
            disabled && 'pointer-events-none opacity-50 select-none',
            classNames?.table,
        )}
    >
        <TableHeader>
            <TableRow className={classNames?.row}>
                {columns.map((col, idx) => (
                    <TableHead
                        key={idx}
                        className={cn(
                            classNames?.header,
                            getStickyClassName('head', col.sticky),
                            col.headerClassName,
                        )}
                    >
                        {col.header}
                    </TableHead>
                ))}
            </TableRow>
        </TableHeader>
        <TableBody>
            <StaticTableBody
                data={data}
                columns={columns}
                getRowKey={getRowKey}
                getRowClassName={getRowClassName}
                getRowAttributes={getRowAttributes}
                classNames={classNames}
            />
        </TableBody>
    </Table>
);
