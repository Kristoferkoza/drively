import { cn } from '@/lib/cn';
import {
    WEEKDAYS,
    type DayLabelVariant,
    type DayOfWeek,
} from '@/lib/time/constants';
import type { WeeklyAvailability } from '@/lib/time/schemas';
import { safeGet } from '@/utils/safeGet';

import { DayAvailabilityHours } from './DayAvailabilityHours';

interface WeeklyAvailabilityHoursProps {
    /** Weekly availability object keyed by day of week (e.g. MONDAY, TUESDAY...). */
    availability: WeeklyAvailability;

    /**
     * Day label format.
     * - `full`: full day name
     * - `short`: abbreviated day name
     *
     * @default 'full'
     */
    dayLabelVariant?: DayLabelVariant;

    /**
     * Controls whether disabled/closed days should be rendered.
     *
     * @default true
     */
    showClosedDays?: boolean;

    /**
     * Label displayed for disabled/closed days.
     *
     * @default 'Zamknięte'
     */
    closedLabel?: string;

    /** Optional additional classes applied to the container. */
    className?: string;

    /**
     * Whether to highlight the current day row.
     *
     * @default true
     */
    highlightToday?: boolean;
}

/**
 * Maps JavaScript `Date#getDay()` (0..6, Sunday..Saturday) to the internal `DayOfWeek` enum.
 */
const JS_DAY_TO_DAY_OF_WEEK: Record<number, DayOfWeek> = {
    0: 'SUNDAY',
    1: 'MONDAY',
    2: 'TUESDAY',
    3: 'WEDNESDAY',
    4: 'THURSDAY',
    5: 'FRIDAY',
    6: 'SATURDAY',
};

/**
 * Renders a weekly availability schedule as a list of day rows.
 *
 * Each row is rendered via `DayAvailabilityHours` (day label on the left, formatted hours on the right).
 * Closed days can be optionally hidden, and the current day can be highlighted.
 */
export const WeeklyAvailabilityHours = ({
    availability,
    dayLabelVariant = 'full',
    showClosedDays = true,
    closedLabel = 'Zamknięte',
    className,
    highlightToday = true,
}: WeeklyAvailabilityHoursProps) => {
    const days = WEEKDAYS as readonly DayOfWeek[];

    /**
     * The current day in `DayOfWeek` format, used to highlight the matching row.
     * When `highlightToday` is disabled, this is set to `null`.
     */
    const today = highlightToday
        ? JS_DAY_TO_DAY_OF_WEEK[new Date().getDay()]
        : null;

    return (
        <div className={cn('space-y-1 sm:space-y-2', className)}>
            {days.map((day) => {
                const dayAvailability = safeGet(availability, day);

                if (!dayAvailability) return null;
                if (!showClosedDays && !dayAvailability.enabled) return null;

                return (
                    <DayAvailabilityHours
                        key={day}
                        day={day}
                        dayAvailability={dayAvailability}
                        dayLabelVariant={dayLabelVariant}
                        closedLabel={closedLabel}
                        isToday={today === day}
                    />
                );
            })}
        </div>
    );
};
