import type { ComponentProps } from 'react';

import { cn } from '@/lib/cn';

// Two columns on a phone: four full-width tiles pushed the list off the first screen.
export const MetricTileGrid = ({
    className,
    ...props
}: ComponentProps<'div'>) => (
    <div
        className={cn('grid grid-cols-2 gap-3 xl:grid-cols-4', className)}
        {...props}
    />
);
