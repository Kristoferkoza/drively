import { cn } from '@/lib/cn';
import {
    WEEKDAYS,
    type DayLabelVariant,
    type DayOfWeek,
} from '@/lib/time/constants';
import type { WeeklyAvailability } from '@/lib/time/schemas';
import { safeGet } from '@/utils/safe-get';

import { DayAvailabilityHours } from './DayAvailabilityHours';

interface WeeklyAvailabilityHoursProps {
    /** Weekly availability object keyed by day of week (e.g. MONDAY, TUESDAY...). */
    availability: WeeklyAvailability;

    /** @default 'full' */
    dayLabelVariant?: DayLabelVariant;

    /** @default true */
    showClosedDays?: boolean;

    /** Label for a closed day. @default 'Zamknięte' */
    closedLabel?: string;

    className?: string;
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

export const WeeklyAvailabilityHours = ({
    availability,
    dayLabelVariant = 'full',
    showClosedDays = true,
    closedLabel = 'Zamknięte',
    className,
}: WeeklyAvailabilityHoursProps) => {
    const days = WEEKDAYS as readonly DayOfWeek[];

    /**
     * The current day in `DayOfWeek` format, used to highlight the matching row.
     */
    const today = JS_DAY_TO_DAY_OF_WEEK[new Date().getDay()];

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
