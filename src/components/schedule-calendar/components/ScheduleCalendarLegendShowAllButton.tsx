'use client';

import type { ReactNode } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import { Button } from '@/components/ui/button';

import { cn } from '@/lib/cn';

interface ScheduleCalendarLegendShowAllButtonProps {
    filterParamName: string;
    children?: ReactNode;
    className?: string;
}

/** Clears the shared calendar legend filter while preserving other route params. */
export const ScheduleCalendarLegendShowAllButton = ({
    filterParamName,
    children = 'Pokaż wszystko',
    className,
}: ScheduleCalendarLegendShowAllButtonProps) => {
    const pathname = usePathname();
    const router = useRouter();
    const searchParams = useSearchParams();

    const handleClick = () => {
        const nextSearchParams = new URLSearchParams(searchParams.toString());
        nextSearchParams.delete(filterParamName);

        const queryString = nextSearchParams.toString();
        const href = queryString ? `${pathname}?${queryString}` : pathname;

        router.push(href, { scroll: false });
    };

    return (
        <Button
            type="button"
            variant="outline"
            size="xs"
            className={cn('px-3 py-1.5 text-xs font-bold', className)}
            onClick={handleClick}
        >
            {children}
        </Button>
    );
};
