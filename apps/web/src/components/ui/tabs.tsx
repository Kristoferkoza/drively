'use client';

import type * as React from 'react';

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

const TabsList = ({
    className,
    ...props
}: React.ComponentProps<typeof TabsPrimitive.List>) => {
    return (
        <TabsPrimitive.List
            data-slot="tabs-list"
            className={cn(
                'bg-muted/40 w-full rounded-lg border p-1',
                'group-data-[orientation=horizontal]/tabs:grid',
                'group-data-[orientation=horizontal]/tabs:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))]',
                'group-data-[orientation=horizontal]/tabs:gap-x-2 group-data-[orientation=horizontal]/tabs:gap-y-1',
                'max-sm:group-data-[orientation=horizontal]/tabs:grid-cols-[repeat(auto-fit,minmax(3.25rem,1fr))] max-sm:group-data-[orientation=horizontal]/tabs:gap-1',
                'group-data-[orientation=vertical]/tabs:flex group-data-[orientation=vertical]/tabs:flex-col group-data-[orientation=vertical]/tabs:gap-1',
                'text-muted-foreground',
                className,
            )}
            {...props}
        />
    );
};

const TabsTrigger = ({
    className,
    ...props
}: React.ComponentProps<typeof TabsPrimitive.Trigger>) => {
    return (
        <TabsPrimitive.Trigger
            data-slot="tabs-trigger"
            className={cn(
                // Seven pixels short of a thumb at the drawn padding, and a tab is
                // the coarsest thing on the screen to aim at.
                'group inline-flex w-full min-w-0 items-center justify-center gap-2 rounded-lg px-3 py-2.5 max-sm:min-h-11',
                'focus-visible:focus-ring text-sm transition-colors',
                'whitespace-nowrap',
                'disabled:pointer-events-none disabled:opacity-50',
                "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5 sm:[&_svg:not([class*='size-'])]:size-4",
                'max-sm:px-2 max-sm:py-2',
                'group-data-[orientation=vertical]/tabs:justify-start',
                'text-muted-foreground hover:bg-background/60 hover:text-foreground',
                'data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:font-bold',
                'data-[state=active]:ring-1 data-[state=active]:ring-black/5',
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

export { Tabs, TabsList, TabsTrigger, TabsContent };
