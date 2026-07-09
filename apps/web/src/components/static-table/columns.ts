// Base Properties
// ===============

export type ColumnWidth = 'auto' | 'fit' | 'full';
export type StickyPosition = 'left' | 'right';
export type ColumnRole = 'title' | 'action' | 'meta' | 'hidden';

type ColumnCell<TData, TValue> = {
    render(row: TData, value: TValue): React.ReactNode;
}['render'];

/** Base properties shared by all column types */
interface ColumnDefBase {
    /** Column header text */
    header?: string;
    /** Class name for header cell */
    headerClassName?: string;
    /** Class name for data cells */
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

// Column Definitions
// ==================

/** Column with property key for data access */
interface ColumnDefAccessorKey<TData, TValue> extends ColumnDefBase {
    /** Property key to access data from row */
    accessorKey: keyof TData;
    /** Excluded in this type */
    accessorFn?: never;
    /** Optional custom cell renderer */
    cell?: ColumnCell<TData, TValue>;
}

/** Column with custom data access function */
interface ColumnDefAccessorFn<TData, TValue> extends ColumnDefBase {
    /** Excluded in this type */
    accessorKey?: never;
    /** Function to extract data from row */
    accessorFn: (row: TData) => TValue;
    /** Optional custom cell renderer */
    cell?: ColumnCell<TData, TValue>;
}

/** Column with custom rendering */
interface ColumnDefStatic<TData> extends ColumnDefBase {
    /** Excluded in this type */
    accessorKey?: never;
    /** Excluded in this type */
    accessorFn?: never;
    /** Custom cell renderer */
    cell: ColumnCell<TData, undefined>;
}

/** Union type for all column definitions */
export type ColumnDef<TData, TValue = unknown> =
    | ColumnDefAccessorKey<TData, TValue>
    | ColumnDefAccessorFn<TData, TValue>
    | ColumnDefStatic<TData>;

/**
 * Column definition type accepted by StaticTable after column value types
 * are erased.
 */
export type StaticTableColumnDef<TData> = ColumnDef<TData, unknown>;

// Type Guards
// ===========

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

// Column Creation Helper
// ======================

/**
 * Creates a column definition for StaticTable with proper type inference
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

// Overload for accessor key columns
export function createColumn<TData, TValue>(
    col: ColumnDefAccessorKey<TData, TValue>,
): ColumnDefAccessorKey<TData, TValue>;

// Overload for accessor function columns
export function createColumn<TData, TValue>(
    col: ColumnDefAccessorFn<TData, TValue>,
): ColumnDefAccessorFn<TData, TValue>;

// Overload for static columns
export function createColumn<TData>(
    col: ColumnDefStatic<TData>,
): ColumnDefStatic<TData>;

// Implementation
export function createColumn<TData, TValue = unknown>(
    col: ColumnDef<TData, TValue>,
): ColumnDef<TData, TValue> {
    return col;
}
