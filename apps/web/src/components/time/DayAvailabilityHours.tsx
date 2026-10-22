import { cn } from '@/lib/cn';
import type { DayAvailability, DayOfWeek } from '@/lib/time';
import { formatDayAvailability, getDayLabel } from '@/lib/time/utils';

interface DayAvailabilityHoursProps {
    day: DayOfWeek;
    dayAvailability: DayAvailability;
    isToday: boolean;
}

/**
 * Renders a single row with a day label (left) and formatted availability hours (right).
 */
export const DayAvailabilityHours = ({
    day,
    dayAvailability,
    isToday,
}: DayAvailabilityHoursProps) => (
    <div
        aria-current={isToday ? 'date' : undefined}
        className={cn(
            // Mobile: stack; >=sm: label takes required width, hours wrap in remaining space
            'hover:bg-muted/30 grid grid-cols-1 gap-1 rounded-md px-2 py-1 sm:grid-cols-[max-content_minmax(0,1fr)] sm:items-start sm:gap-4 sm:px-3',
            // Make highlight look good even when stacked
            isToday && 'bg-muted/50 hover:bg-muted/80 font-bold',
        )}
    >
        <div className="text-muted-foreground whitespace-nowrap capitalize">
            {getDayLabel(day)}
        </div>

        <div className="min-w-0 text-left wrap-break-word sm:justify-self-end sm:text-right">
            {formatDayAvailability(dayAvailability)}
        </div>
    </div>
);
