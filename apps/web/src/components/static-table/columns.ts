export type ColumnWidth = 'auto' | 'fit' | 'full';
export type StickyPosition = 'left' | 'right';
type ColumnRole = 'title' | 'action' | 'meta' | 'hidden';

type ColumnCell<TData, TValue> = {
    render(row: TData, value: TValue): React.ReactNode;
}['render'];

interface ColumnDefBase {
    header?: string;
    headerClassName?: string;
    cellClassName?: string;
    // 'auto' natural width, 'fit' the minimum that holds the content, 'full'
    // everything left over.
    width?: ColumnWidth;
    // Sticks the column to one edge during horizontal scroll.
    sticky?: StickyPosition;
    // Where the column lands in the card layout below `md`: heading, badge
    // beside it, footer button, or dropped from the card while staying in the
    // desktop table. A column with no role becomes a labelled row in the card
    // body, and with no 'title' anywhere the first full-width column heads it.
    role?: ColumnRole;
}

// The three shapes are mutually exclusive by construction: each one declares
// the other accessors as `never`, so the union below discriminates without a
// tag field and a column carrying both an accessorKey and an accessorFn does
// not compile.
interface ColumnDefAccessorKey<TData, TValue> extends ColumnDefBase {
    accessorKey: keyof TData;
    accessorFn?: never;
    cell?: ColumnCell<TData, TValue>;
}

interface ColumnDefAccessorFn<TData, TValue> extends ColumnDefBase {
    accessorKey?: never;
    accessorFn: (row: TData) => TValue;
    cell?: ColumnCell<TData, TValue>;
}

interface ColumnDefStatic<TData> extends ColumnDefBase {
    accessorKey?: never;
    accessorFn?: never;
    cell: ColumnCell<TData, undefined>;
}

export type ColumnDef<TData, TValue = unknown> =
    | ColumnDefAccessorKey<TData, TValue>
    | ColumnDefAccessorFn<TData, TValue>
    | ColumnDefStatic<TData>;

export type StaticTableColumnDef<TData> = ColumnDef<TData, unknown>;

export const isAccessorKeyColumn = <TData, TValue>(
    column: ColumnDef<TData, TValue>,
): column is ColumnDefAccessorKey<TData, TValue> =>
    column.accessorKey !== undefined;

export const isAccessorFnColumn = <TData, TValue>(
    column: ColumnDef<TData, TValue>,
): column is ColumnDefAccessorFn<TData, TValue> =>
    column.accessorFn !== undefined;

export const isStaticColumn = <TData, TValue>(
    column: ColumnDef<TData, TValue>,
): column is ColumnDefStatic<TData> =>
    !isAccessorKeyColumn(column) && !isAccessorFnColumn(column);

// Identity at runtime: the overloads below pin `TValue` from the accessor
// instead of widening it to `unknown` at the call site.
export function createColumn<TData, TValue>(
    col: ColumnDefAccessorKey<TData, TValue>,
): ColumnDefAccessorKey<TData, TValue>;

export function createColumn<TData, TValue>(
    col: ColumnDefAccessorFn<TData, TValue>,
): ColumnDefAccessorFn<TData, TValue>;

export function createColumn<TData>(
    col: ColumnDefStatic<TData>,
): ColumnDefStatic<TData>;

export function createColumn<TData, TValue = unknown>(
    col: ColumnDef<TData, TValue>,
): ColumnDef<TData, TValue> {
    return col;
}
