'use client';

import type * as React from 'react';

import { Slot } from 'radix-ui';

import { cn } from '@/lib/cn';
import { safeGet } from '@/utils/safe-get';

export type SelectOptionRowSize = 'sm' | 'default';

// Height, padding, text size and the fill under the cursor for every option row
// in the panel. The three lists render three different elements and three
// different selection marks, but a reader comparing a list with a search box to
// one without sees the same row, which is what this file is for.
const sizeClasses: Record<SelectOptionRowSize, string> = {
    default: 'gap-2 px-4 py-3 text-base [&_svg:not([class*="size-"])]:size-4',
    sm: 'gap-1.5 px-3 py-2 text-sm [&_svg:not([class*="size-"])]:size-3.5',
};

export const SelectOptionRow = ({
    size = 'default',
    className,
    ...props
}: React.ComponentProps<typeof Slot.Root> & {
    size?: SelectOptionRowSize;
}) => (
    <Slot.Root
        data-slot="select-option-row"
        className={cn(
            'text-foreground relative flex w-full cursor-default items-center rounded-md outline-hidden select-none',
            // Three lists, three ways of pointing at a row: Radix moves focus on
            // pointer move, the searchable list marks the active index itself,
            // and the multi-select is a plain button. All three light the same fill.
            'focus:bg-accent hover:bg-accent data-[active=true]:bg-accent',
            'focus:text-accent-foreground data-[active=true]:text-accent-foreground',
            // In dark mode the accent fill sits within half a Lab lightness step
            // of the popover, so the ring is what shows the keyboard cursor at all.
            'focus:ring-ring focus:ring-2 focus:ring-inset',
            'data-[active=true]:ring-ring data-[active=true]:ring-2 data-[active=true]:ring-inset',
            'data-disabled:pointer-events-none data-disabled:opacity-50',
            '[&_svg]:pointer-events-none [&_svg]:shrink-0',
            safeGet(sizeClasses, size),
            className,
        )}
        {...props}
    />
);
