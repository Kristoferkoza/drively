'use client';

import * as React from 'react';

import { cva, type VariantProps } from 'class-variance-authority';
import { Tabs as TabsPrimitive } from 'radix-ui';

import { cn } from '@/lib/cn';

const Tabs = ({
    className,
    orientation = 'horizontal',
    ...props
}: React.ComponentProps<typeof TabsPrimitive.Root>) => {
    return (
        <TabsPrimitive.Root
            data-slot="tabs"
            data-orientation={orientation}
            orientation={orientation}
            className={cn('group/tabs flex flex-col gap-6', className)}
            {...props}
        />
    );
};

const tabsListVariants = cva(
    cn(
        'bg-muted/40 w-full rounded-lg border p-1',
        'group-data-[orientation=horizontal]/tabs:grid',
        'group-data-[orientation=horizontal]/tabs:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))]',
        'group-data-[orientation=horizontal]/tabs:gap-x-2 group-data-[orientation=horizontal]/tabs:gap-y-1',
        'max-sm:group-data-[orientation=horizontal]/tabs:grid-cols-[repeat(auto-fit,minmax(3.25rem,1fr))] max-sm:group-data-[orientation=horizontal]/tabs:gap-1',
        'group-data-[orientation=vertical]/tabs:flex group-data-[orientation=vertical]/tabs:flex-col group-data-[orientation=vertical]/tabs:gap-1',
        'text-muted-foreground',
    ),
    {
        variants: {
            variant: {
                default: '',
                line: 'bg-transparent border-0 p-0 rounded-none text-muted-foreground',
            },
        },
        defaultVariants: {
            variant: 'default',
        },
    },
);

const TabsList = ({
    className,
    variant = 'default',
    ...props
}: React.ComponentProps<typeof TabsPrimitive.List> &
    VariantProps<typeof tabsListVariants>) => {
    return (
        <TabsPrimitive.List
            data-slot="tabs-list"
            data-variant={variant}
            className={cn(tabsListVariants({ variant }), className)}
            {...props}
        />
    );
};

const tabsTriggerVariants = cva(
    cn(
        'group inline-flex w-full min-w-0 items-center justify-center gap-2 rounded-lg px-3 py-2.5',
        'text-sm transition-colors focus-visible:focus-ring',
        'whitespace-nowrap',
        'disabled:pointer-events-none disabled:opacity-50',
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5 sm:[&_svg:not([class*='size-'])]:size-4",
        'max-sm:px-2 max-sm:py-2',
        'group-data-[orientation=vertical]/tabs:justify-start',
    ),
    {
        variants: {
            variant: {
                default: cn(
                    'text-muted-foreground hover:bg-background/60 hover:text-foreground',
                    'data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:font-bold',
                    'data-[state=active]:data-[state=active]:ring-1 data-[state=active]:ring-black/5',
                ),
                line: cn(
                    'rounded-md px-2 py-2 text-muted-foreground hover:text-foreground',
                    'data-[state=active]:text-foreground data-[state=active]:font-bold',
                    'relative',
                    'after:bg-foreground after:absolute after:opacity-0 after:transition-opacity',
                    'group-data-[orientation=horizontal]/tabs:after:inset-x-2 group-data-[orientation=horizontal]/tabs:after:-bottom-1 group-data-[orientation=horizontal]/tabs:after:h-0.5',
                    'group-data-[orientation=vertical]/tabs:after:inset-y-2 group-data-[orientation=vertical]/tabs:after:-right-1 group-data-[orientation=vertical]/tabs:after:w-0.5',
                    'data-[state=active]:after:opacity-100',
                ),
            },
        },
        defaultVariants: {
            variant: 'default',
        },
    },
);

const TabsTrigger = ({
    className,
    ...props
}: React.ComponentProps<typeof TabsPrimitive.Trigger>) => {
    return (
        <TabsPrimitive.Trigger
            data-slot="tabs-trigger"
            className={cn(
                tabsTriggerVariants({ variant: 'default' }),
                `group-data-[variant=line]/tabs-list:${tabsTriggerVariants({
                    variant: 'default',
                })}`,
                className,
            )}
            {...props}
        />
    );
};

const TabsContent = ({
    className,
    ...props
}: React.ComponentProps<typeof TabsPrimitive.Content>) => {
    return (
        <TabsPrimitive.Content
            data-slot="tabs-content"
            className={cn('flex-1 outline-none', className)}
            {...props}
        />
    );
};

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants };
