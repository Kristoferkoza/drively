'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import { cn } from '@/lib/cn';

import { getScheduleCalendarLegendDotClassName } from '../styles';

interface ScheduleCalendarLegendToggleButtonProps {
    type: string;
    label: string;
    isHidden: boolean;
    filterParamName: string;
}

const getLegendFilterParamValues = (
    searchParams: URLSearchParams,
    name: string,
) =>
    searchParams
        .getAll(name)
        .flatMap((value) => value.split(','))
        .map((value) => value.trim())
        .filter(Boolean);

/**
 * Button-based legend toggle that preserves current route filters.
 *
 * Keeping the toggle URL-driven makes the shared calendar reusable from server
 * routes that pass custom render hooks. The calendar can filter its server data
 * from search params while this client island only builds the next href.
 */
export const ScheduleCalendarLegendToggleButton = ({
    type,
    label,
    isHidden,
    filterParamName,
}: ScheduleCalendarLegendToggleButtonProps) => {
    const pathname = usePathname();
    const router = useRouter();
    const searchParams = useSearchParams();
    const nextSearchParams = new URLSearchParams(searchParams.toString());
    const nextHiddenTypes = new Set(
        getLegendFilterParamValues(nextSearchParams, filterParamName),
    );

    nextSearchParams.delete(filterParamName);

    if (isHidden) {
        nextHiddenTypes.delete(type);
    } else {
        nextHiddenTypes.add(type);
    }

    for (const hiddenType of nextHiddenTypes) {
        nextSearchParams.append(filterParamName, hiddenType);
    }

    const queryString = nextSearchParams.toString();
    const href = queryString ? `${pathname}?${queryString}` : pathname;

    return (
        <button
            type="button"
            aria-pressed={!isHidden}
            aria-label={isHidden ? `Pokaż: ${label}` : `Ukryj: ${label}`}
            title={isHidden ? `Pokaż: ${label}` : `Ukryj: ${label}`}
            className={cn(
                'hover:bg-muted/70 focus-visible:ring-ring inline-flex items-center gap-2 rounded-md border px-2 py-1 font-bold transition hover:border-gray-300 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-hidden',
                isHidden
                    ? 'bg-muted/40 text-muted-foreground border-gray-200 opacity-60'
                    : 'bg-card text-foreground border-gray-200 shadow-xs',
            )}
            onClick={() => router.push(href, { scroll: false })}
        >
            <span
                className={cn(
                    'size-3 rounded-sm shadow-xs transition',
                    getScheduleCalendarLegendDotClassName(type),
                    isHidden && 'opacity-50 grayscale',
                )}
                aria-hidden="true"
            />
            <span className={cn('truncate', isHidden && 'line-through')}>
                {label}
            </span>
        </button>
    );
};
