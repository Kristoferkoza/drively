import type { ComponentProps } from 'react';

import { cn } from '@/lib/cn';

export const MetricTileGrid = ({
    className,
    ...props
}: ComponentProps<'div'>) => (
    <div
        className={cn('grid gap-3 sm:grid-cols-2 xl:grid-cols-4', className)}
        {...props}
    />
);
