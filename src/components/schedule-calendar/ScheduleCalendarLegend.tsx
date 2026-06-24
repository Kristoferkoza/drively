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
    <div className="rounded-2xl border border-gray-200 bg-card px-3 py-2 shadow-sm">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm">
            <p className="font-bold text-muted-foreground">Legenda</p>
            {legend.map((item) => (
                <div key={item.type} className="flex items-center gap-2">
                    <span
                        className={`size-3.5 rounded-full shadow-xs ${getScheduleCalendarLegendDotClassName(
                            item.type,
                        )}`}
                        aria-hidden="true"
                    />
                    <span className="text-muted-foreground">
                        {item.label}
                    </span>
                </div>
            ))}
        </div>
    </div>
);
