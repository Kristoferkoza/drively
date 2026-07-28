import { Fragment } from 'react';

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
    type StaticTableColumnDef,
    type StickyPosition,
} from './columns';

/** One message for both layouts, so the table and the cards cannot drift. */
const EMPTY_MESSAGE = 'Brak wyników.';

export interface StaticTableProps<TData> {
    /** Array of data to render in table rows */
    data: TData[];
    /** Column definitions */
    columns: StaticTableColumnDef<TData>[];
    /**
     * Accessible name of the table, rendered as a visually hidden caption.
     * Without it a screen reader announces an unnamed table, which is useless
     * on a screen that carries more than one.
     */
    caption?: string;
    /** Replaces the default "no results" copy in both layouts. */
    emptyMessage?: React.ReactNode;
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

// The pinned edge is drawn with a border, not a drop shadow: the raw slate
// shadow used before is invisible on a dark surface, and elevation in the page
// flow is carried by an edge everywhere else in the product.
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
                  'border-border left-0 border-r',
                  'after:pointer-events-none after:absolute after:top-0 after:right-[-16px] after:h-full after:w-4 after:bg-inherit after:content-[""]',
                  'after:[mask-image:linear-gradient(to_right,black,transparent)]',
              ]
            : [
                  'border-border right-0 border-l',
                  'after:pointer-events-none after:absolute after:top-0 after:left-[-16px] after:h-full after:w-4 after:bg-inherit after:content-[""]',
                  'after:[mask-image:linear-gradient(to_left,black,transparent)]',
              ],
    );
};

const StaticTableBody = <TData,>({
    data,
    columns,
    emptyMessage = EMPTY_MESSAGE,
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
                    {emptyMessage}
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
 * Mobile card layout, used below `md`. Each row becomes a card built from the
 * same column definitions:
 * - `role: 'title'` (or the first `width: 'full'` column) is the heading;
 * - `role: 'meta'` columns render as badges in the header, next to the title;
 * - `role: 'action'` columns are full-width buttons in the footer;
 * - `role: 'hidden'` columns are dropped from the card (kept in the table);
 * - the rest render as `header` -> value rows in the card body.
 */
const StaticTableCards = <TData,>({
    data,
    columns,
    emptyMessage = EMPTY_MESSAGE,
    getRowKey,
    getRowClassName,
    getRowAttributes,
}: StaticTableProps<TData>) => {
    if (!data.length) {
        return (
            <div className="bg-card text-muted-foreground rounded-lg border p-4 text-center">
                {emptyMessage}
            </div>
        );
    }

    const titleColumn =
        columns.find((col) => col.role === 'title') ??
        columns.find((col) => col.width === 'full') ??
        columns[0];
    const metaColumns = columns.filter((col) => col.role === 'meta');
    const actionColumns = columns.filter((col) => col.role === 'action');
    const bodyColumns = columns.filter(
        (col) =>
            col !== titleColumn &&
            col.role !== 'meta' &&
            col.role !== 'action' &&
            col.role !== 'hidden',
    );

    return (
        <ul className="flex flex-col gap-3">
            {data.map((row, rowIdx) => {
                const rowKey = getRowKey?.(row) ?? rowIdx;

                return (
                    <li
                        key={rowKey}
                        className={cn(
                            'bg-card border-border flex flex-col gap-3 rounded-lg border p-4',
                            getRowClassName?.(row),
                        )}
                        {...getRowAttributes?.(row)}
                    >
                        {(titleColumn || metaColumns.length > 0) && (
                            <div className="flex items-start justify-between gap-3">
                                {titleColumn && (
                                    <div className="min-w-0">
                                        {getCellData(titleColumn, row)}
                                    </div>
                                )}
                                {metaColumns.length > 0 && (
                                    <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                                        {metaColumns.map((col, colIdx) => (
                                            <div key={colIdx}>
                                                {getCellData(col, row)}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {bodyColumns.length > 0 && (
                            <dl className="border-border grid grid-cols-[auto_1fr] gap-x-6 gap-y-2.5 border-t pt-3 text-sm">
                                {bodyColumns.map((col, colIdx) =>
                                    col.header ? (
                                        <Fragment key={colIdx}>
                                            <dt className="text-muted-foreground">
                                                {col.header}
                                            </dt>
                                            <dd className="text-foreground min-w-0">
                                                {getCellData(col, row)}
                                            </dd>
                                        </Fragment>
                                    ) : (
                                        <dd
                                            key={colIdx}
                                            className="col-span-2 min-w-0"
                                        >
                                            {getCellData(col, row)}
                                        </dd>
                                    ),
                                )}
                            </dl>
                        )}

                        {actionColumns.length > 0 && (
                            <div className="flex flex-col gap-2">
                                {actionColumns.map((col, colIdx) => (
                                    <div key={colIdx}>
                                        {getCellData(col, row)}
                                    </div>
                                ))}
                            </div>
                        )}
                    </li>
                );
            })}
        </ul>
    );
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
    caption,
    emptyMessage,
    getRowKey,
    getRowClassName,
    getRowAttributes,
    disabled,
    classNames,
}: StaticTableProps<TData>) => (
    <>
        <div
            className={cn(
                // `print:block` matters for tables that are also filed on
                // paper: an A4 page is 794 CSS px, only 26 px above the `md`
                // breakpoint, so without it a slightly narrower page would
                // print the card layout instead of the document.
                'hidden md:block print:block',
                disabled && 'pointer-events-none opacity-50 select-none',
            )}
            // Removing pointer events without saying so leaves a keyboard or
            // screen-reader user pressing a control that silently does nothing.
            aria-disabled={disabled || undefined}
        >
            <Table className={classNames?.table}>
                {caption ? (
                    <caption className="sr-only">{caption}</caption>
                ) : null}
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
                        emptyMessage={emptyMessage}
                        getRowKey={getRowKey}
                        getRowClassName={getRowClassName}
                        getRowAttributes={getRowAttributes}
                        classNames={classNames}
                    />
                </TableBody>
            </Table>
        </div>

        <div
            className={cn(
                'md:hidden print:hidden',
                disabled && 'pointer-events-none opacity-50 select-none',
            )}
            aria-disabled={disabled || undefined}
        >
            {caption ? <h2 className="sr-only">{caption}</h2> : null}
            <StaticTableCards
                data={data}
                columns={columns}
                emptyMessage={emptyMessage}
                getRowKey={getRowKey}
                getRowClassName={getRowClassName}
                getRowAttributes={getRowAttributes}
            />
        </div>
    </>
);
