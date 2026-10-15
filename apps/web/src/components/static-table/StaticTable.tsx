import { DetailItem, DetailList } from '@/components/detail-list';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';

import { cn } from '@/lib/cn';
import { safeGet } from '@/utils/safe-get';

import { SortableTableHead } from './SortableTableHead';
import {
    isAccessorFnColumn,
    isAccessorKeyColumn,
    isStaticColumn,
    type ColumnDef,
    type ColumnWidth,
    type StaticTableColumnDef,
    type StickyPosition,
} from './columns';
import type { TableSort } from './use-table-sort';

/** One message for both layouts, so the table and the cards cannot drift. */
const EMPTY_MESSAGE = 'Brak wyników.';

export interface StaticTableProps<TData> {
    /** Array of data to render in table rows */
    data: TData[];
    columns: StaticTableColumnDef<TData>[];
    // The visually hidden caption, and the group label of the card list this
    // becomes on a phone. Without it a screen reader announces an unnamed
    // table, which is useless on a screen carrying more than one.
    caption?: string;
    /** Replaces the default "no results" copy in both layouts. */
    emptyMessage?: React.ReactNode;
    /** Function to generate unique keys for rows */
    getRowKey?: (row: TData) => React.Key;
    /** Disables table interactions and applies visual disabled state */
    disabled?: boolean;
    /** Turns the header of every column with a `sortKey` into a control that orders the list on the server. */
    sort?: TableSort;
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

const WIDTH_CLASS_NAMES: Record<ColumnWidth, string | null> = {
    auto: null,
    fit: 'w-[1%] whitespace-nowrap',
    full: 'w-full',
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
        return (
            <TableRow key={rowKey} className={classNames?.row}>
                {columns.map((col, colIdx) => {
                    const cellClassName = cn(
                        classNames?.cell,
                        safeGet(WIDTH_CLASS_NAMES, col.width),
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

// The card layout below `md`, built from the same column definitions. Which
// column lands where is decided by `role`, described on `ColumnDefBase`.
const StaticTableCards = <TData,>({
    data,
    columns,
    emptyMessage = EMPTY_MESSAGE,
    getRowKey,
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
                        )}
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
                                            // A card has no header row, so the value carries its column's name.
                                            <div
                                                key={colIdx}
                                                role={
                                                    col.header
                                                        ? 'group'
                                                        : undefined
                                                }
                                                aria-label={col.header}
                                            >
                                                {getCellData(col, row)}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {bodyColumns.length > 0 && (
                            <DetailList
                                unstyled
                                className="border-border grid grid-cols-[auto_1fr] gap-x-6 gap-y-2.5 border-t pt-3 text-sm"
                            >
                                {bodyColumns.map((col, colIdx) =>
                                    col.header ? (
                                        <DetailItem
                                            key={colIdx}
                                            label={col.header}
                                            labelClassName="text-sm"
                                            valueClassName="text-foreground"
                                            bare
                                        >
                                            {getCellData(col, row)}
                                        </DetailItem>
                                    ) : (
                                        <DetailItem
                                            key={colIdx}
                                            valueClassName="col-span-2"
                                            bare
                                        >
                                            {getCellData(col, row)}
                                        </DetailItem>
                                    ),
                                )}
                            </DetailList>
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

// Rendered on the server: a read-only list has no state to hold. A sortable
// header is the one client island, since it writes the order into the address.
export const StaticTable = <TData,>({
    data,
    columns,
    caption,
    emptyMessage,
    getRowKey,
    disabled,
    sort,
    classNames,
}: StaticTableProps<TData>) => (
    <>
        <div
            className={cn(
                // `print:block` matters for tables also filed on paper: an A4 page
                // is 794 CSS px, 26 px above `md`, so a slightly narrower page
                // would print the card layout instead of the document.
                'hidden md:block print:block',
                disabled && 'pointer-events-none opacity-50 select-none',
            )}
            // Removing pointer events without saying so leaves a keyboard or
            // screen-reader user pressing a control that silently does nothing.
            aria-disabled={disabled || undefined}
        >
            <Table className={classNames?.table}>
                {caption && <caption className="sr-only">{caption}</caption>}
                <TableHeader>
                    <TableRow className={classNames?.row}>
                        {columns.map((col, idx) => {
                            const className = cn(
                                classNames?.header,
                                getStickyClassName('head', col.sticky),
                                col.headerClassName,
                            );

                            return sort && col.sortKey && col.header ? (
                                <SortableTableHead
                                    key={idx}
                                    header={col.header}
                                    sortKey={col.sortKey}
                                    sort={sort}
                                    className={className}
                                />
                            ) : (
                                <TableHead key={idx} className={className}>
                                    {col.header}
                                </TableHead>
                            );
                        })}
                    </TableRow>
                </TableHeader>
                <TableBody>
                    <StaticTableBody
                        data={data}
                        columns={columns}
                        emptyMessage={emptyMessage}
                        getRowKey={getRowKey}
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
            // The caption names the card list the way it names the table: as
            // a label, not a heading. A heading here existed on phones only,
            // so the outline changed with the viewport.
            role={caption ? 'group' : undefined}
            aria-label={caption}
        >
            <StaticTableCards
                data={data}
                columns={columns}
                emptyMessage={emptyMessage}
                getRowKey={getRowKey}
            />
        </div>
    </>
);
