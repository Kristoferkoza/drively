import { getCalendarLegendDotClassName } from '../lib/calendar-event-styles';

interface CalendarLegendItem {
    type: string;
    label: string;
}

export const CalendarLegend = ({
    legend,
}: {
    legend: CalendarLegendItem[];
}) => (
    <div className="bg-card flex flex-wrap gap-3 rounded-2xl p-4 text-sm shadow-sm">
        {legend.map((item) => (
            <div key={item.type} className="flex items-center gap-2">
                <span
                    className={`size-3 rounded-full ${getCalendarLegendDotClassName(
                        item.type,
                    )}`}
                    aria-hidden="true"
                />
                <span className="text-muted-foreground">{item.label}</span>
            </div>
        ))}
    </div>
);
