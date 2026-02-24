import {
    WEEKDAYS,
    type DayLabelVariant,
    type DayOfWeek,
} from '@/lib/time/constants';
import type { WeeklyAvailability } from '@/lib/time/schemas';
import { safeGet } from '@/utils/safeGet';

import { DayAvailabilityHours } from './DayAvailabilityHours';

interface WeeklyAvailabilityHoursProps {
    availability: WeeklyAvailability;
    dayLabelVariant?: DayLabelVariant; // 'full' | 'short'
    showClosedDays?: boolean;
    closedLabel?: string;
    className?: string;
}

/**
 * Displays weekly availability in a compact, readable way.
 */
export const WeeklyAvailabilityHours = ({
    availability,
    dayLabelVariant = 'full',
    showClosedDays = true,
    closedLabel = 'Zamknięte',
    className,
}: WeeklyAvailabilityHoursProps) => {
    const days = WEEKDAYS as readonly DayOfWeek[];

    return (
        <div className={className}>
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
                    />
                );
            })}
        </div>
    );
};
