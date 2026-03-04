import { cn } from '@/lib/cn';
import type { DayAvailability, DayOfWeek } from '@/lib/time';
import type { DayLabelVariant } from '@/lib/time/constants';
import { formatDayAvailability, getDayLabel } from '@/lib/time/utils';

interface DayAvailabilityHoursProps {
    /** Day of week to display (e.g. monday, tuesday). */
    day: DayOfWeek;

    /** Availability configuration for the given day. */
    dayAvailability: DayAvailability;

    /**
     * Day label format.
     * - `full`: full day name
     * - `short`: abbreviated day name
     *
     * @default 'full'
     */
    dayLabelVariant?: DayLabelVariant;

    /**
     * Label displayed when the day is disabled / closed.
     *
     * @default 'Zamknięte'
     */
    closedLabel?: string;

    /** Optional additional classes applied to the row container. */
    className?: string;

    /** Highlights the row if it represents the current day. */
    isToday?: boolean;
}

/**
 * Renders a single row with a day label (left) and formatted availability hours (right).
 *
 * The availability text is generated via `formatDayAvailability`, and the label via `getDayLabel`.
 * Useful as a building block for weekly availability lists.
 */
export const DayAvailabilityHours = ({
    day,
    dayAvailability,
    dayLabelVariant = 'full',
    closedLabel = 'Zamknięte',
    className,
    isToday = false,
}: DayAvailabilityHoursProps) => (
    <div
        aria-current={isToday ? 'date' : undefined}
        className={cn(
            // Mobile: stack; >=sm: label takes required width, hours wrap in remaining space
            'grid grid-cols-1 gap-1 px-2 py-1 sm:grid-cols-[max-content_minmax(0,1fr)] sm:items-start sm:gap-4 sm:px-3 hover:bg-muted/30 rounded-md',
            // Make highlight look good even when stacked
            isToday && 'bg-muted/50 hover:bg-muted/80 font-bold',
            className,
        )}
    >
        <div className="text-muted-foreground whitespace-nowrap capitalize">
            {getDayLabel(day, dayLabelVariant)}
        </div>

        <div className="min-w-0 text-left wrap-break-word sm:justify-self-end sm:text-right">
            {formatDayAvailability(dayAvailability, closedLabel)}
        </div>
    </div>
);
