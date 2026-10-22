import { WEEKDAYS, type DayOfWeek } from '@/lib/time/constants';
import type { WeeklyAvailability } from '@/lib/time/schemas';
import { safeGet } from '@/utils/safe-get';

import { DayAvailabilityHours } from './DayAvailabilityHours';

interface WeeklyAvailabilityHoursProps {
    /** Weekly availability object keyed by day of week (e.g. MONDAY, TUESDAY...). */
    availability: WeeklyAvailability;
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
}: WeeklyAvailabilityHoursProps) => {
    const today = JS_DAY_TO_DAY_OF_WEEK[new Date().getDay()];

    return (
        <div className="space-y-1 sm:space-y-2">
            {WEEKDAYS.map((day) => {
                const dayAvailability = safeGet(availability, day);

                if (!dayAvailability) return null;

                return (
                    <DayAvailabilityHours
                        key={day}
                        day={day}
                        dayAvailability={dayAvailability}
                        isToday={today === day}
                    />
                );
            })}
        </div>
    );
};
