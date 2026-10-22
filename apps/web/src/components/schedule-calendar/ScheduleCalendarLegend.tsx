import { ScheduleCalendarLegendPatternKey } from './components/ScheduleCalendarLegendPatternKey';
import { ScheduleCalendarLegendShowAllButton } from './components/ScheduleCalendarLegendShowAllButton';
import { ScheduleCalendarLegendToggleButton } from './components/ScheduleCalendarLegendToggleButton';
import type { ScheduleCalendarLegendItem } from './types';
import {
    formatScheduleCalendarHiddenEventBadge,
    getScheduleCalendarLegendVisibilityState,
} from './utils';

interface ScheduleCalendarLegendProps {
    legend: readonly ScheduleCalendarLegendItem[];
    /** Read-only key items explaining card textures; they filter nothing. */
    patternLegend?: readonly ScheduleCalendarLegendItem[];
    hiddenTypes?: readonly string[];
    /** Entries removed from the timeline by the active legend filters. */
    hiddenEventCount?: number;
    onToggleType: (type: string) => void;
    onShowAll: () => void;
}

// One row above the grid, not a captioned card below it: a key belongs where the
// reader meets the thing it decodes, and the heading said what `aria-pressed`
// chips already say by looking.
export const ScheduleCalendarLegend = ({
    legend,
    patternLegend = [],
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
        <div
            role="group"
            aria-label="Legenda kalendarza"
            className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs sm:text-sm"
        >
            <div className="flex flex-wrap items-center gap-2">
                {legend.map((item) => (
                    <ScheduleCalendarLegendToggleButton
                        key={item.type}
                        type={item.type}
                        label={item.label}
                        tone={item.tone}
                        isHidden={hiddenTypeSet.has(item.type)}
                        onToggle={onToggleType}
                    />
                ))}
            </div>
            {patternLegend.length > 0 && (
                <ScheduleCalendarLegendPatternKey items={patternLegend} />
            )}
            {/* A box of fixed size: the badge and the button appearing never
                re-wrap the row, so hiding a type does not move the grid. */}
            {legend.length > 0 && (
                <div className="ml-auto flex min-h-11 w-full items-center justify-end gap-2 sm:min-h-9 sm:w-84">
                    <p className="text-muted-foreground text-xs font-bold tabular-nums">
                        {visibilityState.visibleCount}/
                        {visibilityState.totalCount} widoczne
                    </p>
                    {hiddenEventCount > 0 && (
                        <p className="text-warning-text text-xs font-bold tabular-nums">
                            {formatScheduleCalendarHiddenEventBadge(
                                hiddenEventCount,
                            )}
                        </p>
                    )}
                    {visibilityState.hasHiddenTypes && (
                        <ScheduleCalendarLegendShowAllButton
                            onShowAll={onShowAll}
                        />
                    )}
                </div>
            )}
        </div>
    );
};
