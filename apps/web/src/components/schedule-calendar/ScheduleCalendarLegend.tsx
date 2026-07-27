import { ScheduleCalendarLegendShowAllButton } from './components/ScheduleCalendarLegendShowAllButton';
import { ScheduleCalendarLegendToggleButton } from './components/ScheduleCalendarLegendToggleButton';
import type { ScheduleCalendarLegendItem } from './types';
import {
    formatScheduleCalendarHiddenEventBadge,
    getScheduleCalendarLegendVisibilityState,
} from './utils';

interface ScheduleCalendarLegendProps {
    legend: readonly ScheduleCalendarLegendItem[];
    hiddenTypes?: readonly string[];
    /** Entries removed from the timeline by the active legend filters. */
    hiddenEventCount?: number;
    onToggleType: (type: string) => void;
    onShowAll: () => void;
}

/**
 * Renders filterable legend controls for calendar event types.
 *
 * Legend item identifiers are kept generic so every calendar integration can map
 * its own event types while users get one predictable interaction: selected
 * items are visible, unselected items are hidden from the timeline. Toggling a
 * legend item updates the shared calendar's in-memory filter (and the shallow
 * URL state) without re-fetching the week from the server.
 */
export const ScheduleCalendarLegend = ({
    legend,
    hiddenTypes = [],
    hiddenEventCount = 0,
    onToggleType,
    onShowAll,
}: ScheduleCalendarLegendProps) => {
    const hiddenTypeSet = new Set(hiddenTypes);
    const visibilityState = getScheduleCalendarLegendVisibilityState(
        legend,
        hiddenTypes,
    );

    return (
        <div className="bg-card border-border rounded-md border px-3 py-2">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-0.5">
                    <p className="text-foreground text-sm font-bold">Legenda</p>
                    <p className="text-muted-foreground text-xs">
                        Kliknij element, aby ukryć lub pokazać go w kalendarzu.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <p className="text-muted-foreground text-xs font-bold tabular-nums">
                        {visibilityState.visibleCount}/
                        {visibilityState.totalCount} widoczne
                    </p>
                    {hiddenEventCount > 0 ? (
                        <p className="text-warning-text text-xs font-bold tabular-nums">
                            {formatScheduleCalendarHiddenEventBadge(
                                hiddenEventCount,
                            )}
                        </p>
                    ) : null}
                    {visibilityState.hasHiddenTypes ? (
                        <ScheduleCalendarLegendShowAllButton
                            onShowAll={onShowAll}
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
                        onToggle={onToggleType}
                    />
                ))}
            </div>
        </div>
    );
};
