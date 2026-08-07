'use client';

import * as React from 'react';

import { DropdownMenu as DropdownMenuPrimitive } from 'radix-ui';

import { cn } from '@/lib/cn';

const DropdownMenu = ({
    ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Root>) => {
    return <DropdownMenuPrimitive.Root data-slot="dropdown-menu" {...props} />;
};

const DropdownMenuTrigger = ({
    ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Trigger>) => {
    return (
        <DropdownMenuPrimitive.Trigger
            data-slot="dropdown-menu-trigger"
            {...props}
        />
    );
};

type DropdownMenuContentProps = React.ComponentProps<
    typeof DropdownMenuPrimitive.Content
> & {
    container?: React.ComponentProps<
        typeof DropdownMenuPrimitive.Portal
    >['container'];
};

const DropdownMenuContent = ({
    className,
    sideOffset = 4,
    align = 'end',
    container,
    ...props
}: DropdownMenuContentProps) => {
    return (
        <DropdownMenuPrimitive.Portal container={container}>
            <DropdownMenuPrimitive.Content
                data-slot="dropdown-menu-content"
                sideOffset={sideOffset}
                align={align}
                className={cn(
                    'bg-popover text-popover-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 z-50 min-w-48 origin-(--radix-dropdown-menu-content-transform-origin) overflow-hidden rounded-md border p-1 shadow-lg',
                    className,
                )}
                {...props}
            />
        </DropdownMenuPrimitive.Portal>
    );
};

const DropdownMenuItem = ({
    className,
    ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Item>) => {
    return (
        <DropdownMenuPrimitive.Item
            data-slot="dropdown-menu-item"
            className={cn(
                "focus:bg-accent focus:text-accent-foreground focus:ring-ring relative flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm outline-hidden select-none focus:ring-2 focus:ring-inset [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
                className,
            )}
            {...props}
        />
    );
};

const DropdownMenuLabel = ({
    className,
    ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Label>) => {
    return (
        <DropdownMenuPrimitive.Label
            data-slot="dropdown-menu-label"
            className={cn('px-2 py-1.5 text-sm font-bold', className)}
            {...props}
        />
    );
};

const DropdownMenuSeparator = ({
    className,
    ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Separator>) => {
    return (
        <DropdownMenuPrimitive.Separator
            data-slot="dropdown-menu-separator"
            className={cn('bg-border -mx-1 my-1 h-px', className)}
            {...props}
        />
    );
};

export {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
};
