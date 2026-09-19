import { cn } from '@/lib/cn';

import type { SelectOptionRowSize } from '../option-row';

// The closed state of every control that opens a list: the plain select, the one
// with a search box, the multi-select and the date picker. Four implementations
// carried three different heights, and two of them replaced the shared focus
// ring with something of their own or with nothing.
//
// Width is deliberately absent: the plain select sizes to its value, everything
// else fills its column, and that is the caller's business.
export const selectTriggerClassName = (
    size: SelectOptionRowSize = 'default',
    className?: string,
) =>
    cn(
        "border-input data-placeholder:text-muted-foreground [&_svg:not([class*='text-'])]:text-muted-foreground focus-visible:border-ring focus-visible:focus-ring aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:bg-input/30 dark:hover:bg-input/50 flex items-center justify-between rounded-md border bg-white whitespace-nowrap transition-[color,box-shadow] outline-none disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
        size === 'default' && 'h-12 gap-2 px-4 py-0 text-base leading-6',
        // Same rule as the small button: 40 px is a pointer target, a finger
        // gets the 44 px `DESIGN.md` asks for.
        size === 'sm' && 'h-10 gap-1.5 px-3 py-0 text-sm leading-5 max-sm:h-11',
        className,
    );

/** The chevron that says the control opens something, one size per trigger size. */
export const selectTriggerIconClassName = (
    size: SelectOptionRowSize = 'default',
) => cn('shrink-0 opacity-75', size === 'sm' ? 'size-4' : 'size-5');
