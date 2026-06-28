'use client';

import type { ReactNode } from 'react';

import { Button } from '@/components/ui/button';

import { cn } from '@/lib/cn';

interface ScheduleCalendarLegendShowAllButtonProps {
    onShowAll: () => void;
    children?: ReactNode;
    className?: string;
}

/** Clears the shared calendar legend filter so every event type is visible again. */
export const ScheduleCalendarLegendShowAllButton = ({
    onShowAll,
    children = 'Pokaż wszystko',
    className,
}: ScheduleCalendarLegendShowAllButtonProps) => (
    <Button
        type="button"
        variant="outline"
        size="xs"
        className={cn('px-3 py-1.5 text-xs font-bold', className)}
        onClick={onShowAll}
    >
        {children}
    </Button>
);
