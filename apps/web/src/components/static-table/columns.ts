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
    /**
     * Specify column width
     * `'auto'` - natural table column width
     * `'fit'`  - minimum width to fit content
     * `'full'` - takes all available width
     *
     * @default 'auto'
     * */
    width?: ColumnWidth;
    /**
     * Make column sticky during horizontal scroll
     * `'left'`  - stick to left side
     * `'right'` - stick to right side
     * */
    sticky?: StickyPosition;
    /**
     * Role of the column in the responsive card layout (rendered below `md`).
     * `'title'`  - the card heading / identity block.
     * `'meta'`   - a badge shown in the header next to the title (no label).
     * `'action'` - a full-width button in the card footer.
     * `'hidden'` - omitted from the card (deferred to the details view); still
     *              rendered in the desktop table.
     * Columns without a role render as `header` -> value rows in the card body.
     * The `role` is ignored entirely in the desktop table view.
     *
     * If no column is marked `'title'`, the first `width: 'full'` column (or the
     * first column) is used as the card heading.
     * */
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

/**
 * Column definition type accepted by StaticTable after column value types
 * are erased.
 */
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

/**
 * Identity at runtime; it exists so the overloads below pin `TValue` from the
 * accessor instead of widening it to `unknown` at the call site.
 *
 * @example
 * // Accessor key column
 * createColumn<User, string>({
 *     accessorKey: 'name',
 *     header: 'Imię',
 * });
 *
 * // Accessor function column
 * createColumn<User, string>({
 *     accessorFn: (user) => [user.firstName, user.lastName].join(" "),
 *     header: 'Imię i nazwisko',
 * });
 *
 * // Static column
 * createColumn<User>({
 *     cell: (user) => <Button>Edytuj {user.name}</Button>,
 * });
 */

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
