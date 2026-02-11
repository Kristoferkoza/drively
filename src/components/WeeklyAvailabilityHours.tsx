import { WEEKDAYS, type DayLabelVariant, type DayOfWeek } from '@/lib/time/constants';
import type { WeeklyAvailability } from '@/lib/time/schemas';
import { formatDayAvailability, getDayLabel } from '@/lib/time/utils';
import { safeGet } from '@/utils/safeGet';

type Props = {
    availability: WeeklyAvailability;
    dayLabelVariant?: DayLabelVariant; // 'full' | 'short'
    showClosedDays?: boolean;
    closedLabel?: string;
    className?: string;
};

/**
 * Displays weekly availability in a compact, readable way.
 */
export const WeeklyAvailabilityHours = ({
    availability,
    dayLabelVariant = 'full',
    showClosedDays = true,
    closedLabel = 'Zamknięte',
    className,
}: Props) => {
    const rows: React.ReactNode[] = [];

    for (const day of WEEKDAYS) {
        const dayAvailability = safeGet(availability, day as DayOfWeek);
        if (!dayAvailability) continue;

        if (!showClosedDays && !dayAvailability.enabled) continue;

        rows.push(
            <div
                key={day}
                className="flex items-start justify-between gap-4 py-1"
            >
                <div className="text-muted-foreground capitalize">
                    {getDayLabel(day as DayOfWeek, dayLabelVariant)}
                </div>
                <div className="text-right">
                    {formatDayAvailability(dayAvailability, closedLabel)}
                </div>
            </div>,
        );
    }

    return <div className={className}>{rows}</div>;
};
