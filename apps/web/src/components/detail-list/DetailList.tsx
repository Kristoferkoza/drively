import type { ComponentProps, ReactNode } from 'react';

import { cn } from '@/lib/cn';

// The one label-and-value list. Sixteen screens wrote `<dl>` by hand with a
// muted `text-xs` label and drifted on the details; `StaticTable` kept its
// own. Layout stays with the caller: `columns` covers the common grid, and
// `className` the wrapping row of a metric strip or a print document.
interface DetailListProps extends ComponentProps<'dl'> {
    /** Grid columns from the `sm` breakpoint; below it every item is one row. */
    columns?: 2 | 3;
    /** No default grid, gap or size: a row of metrics or a print stylesheet lays it out. */
    unstyled?: boolean;
}

export const DetailList = ({
    columns,
    unstyled = false,
    className,
    ...props
}: DetailListProps) => (
    <dl
        className={cn(
            !unstyled && 'grid gap-2 text-sm',
            columns === 2 && 'sm:grid-cols-2',
            columns === 3 && 'sm:grid-cols-3',
            className,
        )}
        {...props}
    />
);

interface DetailItemProps {
    /** Absent for a value that spans the list on its own, as in a card row. */
    label?: ReactNode;
    children: ReactNode;
    /** Class of the wrapping element; ignored when `bare`. */
    className?: string;
    labelClassName?: string;
    valueClassName?: string;
    /** No wrapper: `dt` and `dd` sit directly in the list, for a two-column grid. */
    bare?: boolean;
    /** The value above the label, the metric strip on an area card. */
    valueFirst?: boolean;
    /** No default classes on the label or the value; a print stylesheet owns them. */
    unstyled?: boolean;
}

export const DetailItem = ({
    label,
    children,
    className,
    labelClassName,
    valueClassName,
    bare = false,
    valueFirst = false,
    unstyled = false,
}: DetailItemProps) => {
    const term =
        label !== undefined && label !== null ? (
            <dt
                className={cn(
                    !unstyled && 'text-muted-foreground text-xs',
                    labelClassName,
                )}
            >
                {label}
            </dt>
        ) : null;
    const value = (
        <dd className={cn(!unstyled && 'min-w-0', valueClassName)}>
            {children}
        </dd>
    );
    const pair = valueFirst ? (
        <>
            {value}
            {term}
        </>
    ) : (
        <>
            {term}
            {value}
        </>
    );

    return bare ? pair : <div className={className}>{pair}</div>;
};
