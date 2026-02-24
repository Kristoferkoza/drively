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
            'flex items-start justify-between gap-4 py-1',
            isToday && 'font-bold',
            className,
        )}
    >
        <div className="text-muted-foreground capitalize">
            {getDayLabel(day, dayLabelVariant)}
        </div>
        <div className="text-right">
            {formatDayAvailability(dayAvailability, closedLabel)}
        </div>
    </div>
);
