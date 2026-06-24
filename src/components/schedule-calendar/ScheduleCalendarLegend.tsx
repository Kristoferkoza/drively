import { ScheduleCalendarLegendShowAllButton } from './components/ScheduleCalendarLegendShowAllButton';
import { ScheduleCalendarLegendToggleButton } from './components/ScheduleCalendarLegendToggleButton';
import { SCHEDULE_CALENDAR_HIDDEN_LEGEND_TYPES_PARAM_NAME } from './constants';
import type { ScheduleCalendarLegendItem } from './types';
import { getScheduleCalendarLegendVisibilityState } from './utils';

interface ScheduleCalendarLegendProps {
    legend: readonly ScheduleCalendarLegendItem[];
    hiddenTypes?: readonly string[];
    filterParamName?: string;
}

/**
 * Renders filterable legend controls for calendar event types.
 *
 * Legend item identifiers are kept generic so every calendar integration can map
 * its own event types while users get one predictable interaction: selected
 * items are visible, unselected items are hidden from the timeline.
 */
export const ScheduleCalendarLegend = ({
    legend,
    hiddenTypes = [],
    filterParamName = SCHEDULE_CALENDAR_HIDDEN_LEGEND_TYPES_PARAM_NAME,
}: ScheduleCalendarLegendProps) => {
    const hiddenTypeSet = new Set(hiddenTypes);
    const visibilityState = getScheduleCalendarLegendVisibilityState(
        legend,
        hiddenTypes,
    );

    return (
        <div className="rounded-md border border-gray-200 bg-card px-3 py-2 shadow-sm">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-0.5">
                    <p className="text-sm font-bold text-foreground">
                        Legenda
                    </p>
                    <p className="text-xs text-muted-foreground">
                        Kliknij element, aby ukryć lub pokazać go w kalendarzu.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <p className="text-xs font-bold text-muted-foreground">
                        {visibilityState.visibleCount}/{visibilityState.totalCount}{' '}
                        widoczne
                    </p>
                    {visibilityState.hasHiddenTypes ? (
                        <ScheduleCalendarLegendShowAllButton
                            filterParamName={filterParamName}
                        />
                    ) : null}
                </div>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs sm:text-sm">
                {legend.map((item) => (
                    <ScheduleCalendarLegendToggleButton
                        key={item.type}
                        type={item.type}
                        label={item.label}
                        isHidden={hiddenTypeSet.has(item.type)}
                        filterParamName={filterParamName}
                    />
                ))}
            </div>
        </div>
    );
};
