import { getScheduleCalendarLegendDotClassName } from './styles';
import type { ScheduleCalendarLegendItem } from './types';

interface ScheduleCalendarLegendProps {
    legend: readonly ScheduleCalendarLegendItem[];
}

/**
 * Renders a compact color legend for calendar event types.
 *
 * The labels come from the feature read model so users see business-friendly
 * language instead of technical event identifiers.
 */
export const ScheduleCalendarLegend = ({
    legend,
}: ScheduleCalendarLegendProps) => (
    <div className="bg-card flex flex-wrap gap-3 rounded-2xl p-4 text-sm shadow-sm">
        {legend.map((item) => (
            <div key={item.type} className="flex items-center gap-2">
                <span
                    className={`size-3 rounded-full ${getScheduleCalendarLegendDotClassName(
                        item.type,
                    )}`}
                    aria-hidden="true"
                />
                <span className="text-muted-foreground">{item.label}</span>
            </div>
        ))}
    </div>
);
