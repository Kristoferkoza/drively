'use client';

import * as React from 'react';

import { cn } from '@/lib/cn';

const Table = ({ className, ...props }: React.ComponentProps<'table'>) => {
    return (
        <div
            data-slot="table-container"
            className="bg-card border-border relative w-full overflow-x-auto rounded-md border shadow-sm"
        >
            <table
                data-slot="table"
                className={cn(
                    'w-full caption-bottom text-sm transition-opacity',
                    className,
                )}
                {...props}
            />
        </div>
    );
};

const TableHeader = ({
    className,
    ...props
}: React.ComponentProps<'thead'>) => {
    return (
        <thead
            data-slot="table-header"
            className={cn(
                '[&_tr]:border-border bg-table-header [&_tr]:border-b',
                className,
            )}
            {...props}
        />
    );
};

const TableBody = ({ className, ...props }: React.ComponentProps<'tbody'>) => {
    return (
        <tbody
            data-slot="table-body"
            className={cn(
                '[&_tr:nth-child(even)>td]:bg-table-row-alt [&_tr:hover>td]:bg-table-row-hover [&_tr[data-state=selected]>td]:bg-table-row-selected [&_tr:last-child]:border-0',
                className,
            )}
            {...props}
        />
    );
};

const TableFooter = ({
    className,
    ...props
}: React.ComponentProps<'tfoot'>) => {
    return (
        <tfoot
            data-slot="table-footer"
            className={cn(
                'bg-muted/60 border-border border-t font-bold [&>tr]:last:border-b-0',
                className,
            )}
            {...props}
        />
    );
};

const TableRow = ({ className, ...props }: React.ComponentProps<'tr'>) => {
    return (
        <tr
            data-slot="table-row"
            className={cn(
                'border-border/80 border-b transition-colors',
                className,
            )}
            {...props}
        />
    );
};

const TableHead = ({ className, ...props }: React.ComponentProps<'th'>) => {
    return (
        <th
            data-slot="table-head"
            scope="col"
            className={cn(
                'text-foreground bg-table-header h-12 px-4 text-left align-middle font-bold whitespace-nowrap first:pl-4 last:pr-4 [&:has([role=checkbox])]:pr-0 *:[[role=checkbox]]:translate-y-0.5',
                className,
            )}
            {...props}
        />
    );
};

const TableCell = ({ className, ...props }: React.ComponentProps<'td'>) => {
    return (
        <td
            data-slot="table-cell"
            className={cn(
                'bg-card px-4 py-2.5 align-middle first:pl-4 last:pr-4 [&:has([role=checkbox])]:pr-0 *:[[role=checkbox]]:translate-y-0.5',
                className,
            )}
            {...props}
        />
    );
};

const TableCaption = ({
    className,
    ...props
}: React.ComponentProps<'caption'>) => {
    return (
        <caption
            data-slot="table-caption"
            className={cn('text-muted-foreground mt-4 text-sm', className)}
            {...props}
        />
    );
};

export {
    Table,
    TableHeader,
    TableBody,
    TableFooter,
    TableHead,
    TableRow,
    TableCell,
    TableCaption,
};
