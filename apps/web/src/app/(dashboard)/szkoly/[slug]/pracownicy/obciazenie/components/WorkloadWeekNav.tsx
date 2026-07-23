'use client';

import { useTransition } from 'react';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { parseAsString, useQueryState } from 'nuqs';

import { PaginationButton } from '@/components/pagination/PaginationButton';
import { Button } from '@/components/ui/button';

import { shiftWeekStart } from '../lib/week';

interface WorkloadWeekNavProps {
    /** Server-resolved Monday of the currently displayed week. */
    weekStart: string;
    /** Formatted "d MMM - d MMM yyyy" label for the displayed week. */
    weekRangeLabel: string;
}

export const WorkloadWeekNav = ({
    weekStart,
    weekRangeLabel,
}: WorkloadWeekNavProps) => {
    const [, setWeekStart] = useQueryState(
        'weekStart',
        parseAsString.withOptions({ shallow: false }),
    );
    const [pending, startTransition] = useTransition();

    const goToWeek = (value: string | null) => {
        startTransition(() => {
            void setWeekStart(value);
        });
    };

    return (
        <div className="flex flex-wrap items-center gap-2" aria-busy={pending}>
            <PaginationButton
                icon={ChevronLeft}
                label="Poprzedni tydzień"
                onClick={() => goToWeek(shiftWeekStart(weekStart, -1))}
                disabled={pending}
            />

            <span className="min-w-40 text-center text-sm font-bold whitespace-nowrap">
                {weekRangeLabel}
            </span>

            <PaginationButton
                icon={ChevronRight}
                label="Następny tydzień"
                onClick={() => goToWeek(shiftWeekStart(weekStart, 1))}
                disabled={pending}
            />

            <Button
                variant="outline"
                size="sm"
                onClick={() => goToWeek(null)}
                disabled={pending}
            >
                Bieżący tydzień
            </Button>
        </div>
    );
};
