'use client';

import { Button } from '@/components/ui/button';

interface ScheduleCalendarLegendShowAllButtonProps {
    onShowAll: () => void;
}

/** Clears the shared calendar legend filter so every event type is visible again. */
export const ScheduleCalendarLegendShowAllButton = ({
    onShowAll,
}: ScheduleCalendarLegendShowAllButtonProps) => (
    <Button
        type="button"
        variant="outline"
        size="xs"
        className="px-3 py-1.5 text-xs font-bold"
        onClick={onShowAll}
    >
        Pokaż wszystko
    </Button>
);
