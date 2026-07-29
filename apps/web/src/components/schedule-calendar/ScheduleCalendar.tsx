'use client';

import { useMemo } from 'react';

import {
    parseAsArrayOf,
    parseAsString,
    parseAsStringLiteral,
    useQueryState,
} from 'nuqs';

import { ScheduleCalendarLegend } from './ScheduleCalendarLegend';
import { ScheduleCalendarDesktopWeekView } from './components/ScheduleCalendarDesktopWeekView';
import { ScheduleCalendarFilteredEmptyState } from './components/ScheduleCalendarFilteredEmptyState';
import { ScheduleCalendarMobileDayView } from './components/ScheduleCalendarMobileDayView';
import { ScheduleCalendarNavigation } from './components/ScheduleCalendarNavigation';
import {
    SCHEDULE_CALENDAR_HIDDEN_LEGEND_TYPES_PARAM_NAME,
    SCHEDULE_CALENDAR_VIEW_PARAM_NAME,
    SCHEDULE_CALENDAR_VIEW_PARAM_VALUES,
} from './constants';
import {
    formatScheduleCalendarDayLabel,
    formatScheduleCalendarWeekRange,
} from './date';
import type {
    ScheduleCalendarEvent,
    ScheduleCalendarLegendItem,
    ScheduleCalendarRenderOptions,
} from './types';
import { useActiveScheduleCalendarView } from './useActiveScheduleCalendarView';
import {
    filterScheduleCalendarEventsByHiddenLegendTypes,
    getScheduleCalendarEventsForDate,
    getScheduleCalendarFilterA11ySummary,
    getScheduleCalendarHiddenLegendTypes,
    getScheduleCalendarLegendVisibilityState,
    groupScheduleCalendarEventsByDate,
    resolveScheduleCalendarDefaultedHiddenTypes,
    serializeScheduleCalendarHiddenTypes,
} from './utils';

interface ScheduleCalendarProps<
    TEvent extends ScheduleCalendarEvent = ScheduleCalendarEvent,
> extends ScheduleCalendarRenderOptions<TEvent> {
    selectedDay: Date;
    weekDays: readonly Date[];
    selectedDate: string;
    events: readonly TEvent[];
    legend?: readonly ScheduleCalendarLegendItem[];
    legendFilterParamName?: string;
    emptyTitle?: string;
    emptyDescription?: string;
    dateParamName?: string;
    navigationStepDays?: number;
    defaultHiddenTypes?: readonly string[];
}

/**
 * Reusable responsive schedule calendar.
 *
 * The component renders shared date navigation with a day/week switch, an
 * optional legend row, a day timeline and a week timeline from the same
 * normalized event array. It is domain-agnostic: school, lesson or student
 * calendars
 * reuse it by passing events that follow the `ScheduleCalendarEvent` contract
 * and optional render hooks for feature-specific actions.
 *
 * It is a client component so legend filtering stays purely visual: toggling a
 * legend item updates the URL through nuqs shallow routing and re-filters the
 * already-fetched events in memory instead of triggering a server round-trip for
 * the same week of data. Because client components cannot receive function props
 * across the server boundary, feature routes pass their `renderEventActions`,
 * `renderEmptySlotAction` and `getEventDetails` hooks from small client wrappers.
 */
export const ScheduleCalendar = <
    TEvent extends ScheduleCalendarEvent = ScheduleCalendarEvent,
>({
    selectedDay,
    weekDays,
    selectedDate,
    events,
    legend,
    legendFilterParamName = SCHEDULE_CALENDAR_HIDDEN_LEGEND_TYPES_PARAM_NAME,
    emptyTitle,
    emptyDescription,
    dateParamName,
    navigationStepDays,
    defaultHiddenTypes,
    renderEventActions,
    renderEmptySlotAction,
    getEventDetails,
    isEventEditable,
    onEventDraftChange,
}: ScheduleCalendarProps<TEvent>) => {
    const breakpointView = useActiveScheduleCalendarView();
    const [view, setView] = useQueryState(
        SCHEDULE_CALENDAR_VIEW_PARAM_NAME,
        parseAsStringLiteral(SCHEDULE_CALENDAR_VIEW_PARAM_VALUES).withDefault(
            'tydzien',
        ),
    );
    const [rawHiddenTypes, setHiddenTypes] = useQueryState(
        legendFilterParamName,
        parseAsArrayOf(parseAsString).withDefault([]),
    );

    // A legend item carrying a pattern is a key, not a filter: lesson statuses
    // are not filterable event types, so they must stay out of every count and
    // out of the hidden-type set.
    const filterLegend = useMemo(
        () => legend?.filter((item) => !item.pattern) ?? [],
        [legend],
    );
    const patternLegend = useMemo(
        () => legend?.filter((item) => item.pattern) ?? [],
        [legend],
    );

    const resolvedRawHiddenTypes = useMemo(
        () =>
            resolveScheduleCalendarDefaultedHiddenTypes(
                rawHiddenTypes,
                defaultHiddenTypes ?? [],
            ),
        [rawHiddenTypes, defaultHiddenTypes],
    );
    const hiddenLegendTypes = useMemo(
        () =>
            getScheduleCalendarHiddenLegendTypes(
                resolvedRawHiddenTypes,
                filterLegend,
            ),
        [resolvedRawHiddenTypes, filterLegend],
    );

    const visibleEvents = useMemo(
        () =>
            filterScheduleCalendarEventsByHiddenLegendTypes(
                events,
                filterLegend,
                hiddenLegendTypes,
            ),
        [events, filterLegend, hiddenLegendTypes],
    );
    const groupedEvents = useMemo(
        () => groupScheduleCalendarEventsByDate(visibleEvents),
        [visibleEvents],
    );
    const occupancyGroupedEvents = useMemo(
        () => groupScheduleCalendarEventsByDate(events),
        [events],
    );
    const selectedDayEvents = useMemo(
        () => getScheduleCalendarEventsForDate(groupedEvents, selectedDay),
        [groupedEvents, selectedDay],
    );
    const selectedDayOccupancyEvents = useMemo(
        () =>
            getScheduleCalendarEventsForDate(
                occupancyGroupedEvents,
                selectedDay,
            ),
        [occupancyGroupedEvents, selectedDay],
    );
    const legendVisibilityState = useMemo(
        () =>
            getScheduleCalendarLegendVisibilityState(
                filterLegend,
                hiddenLegendTypes,
            ),
        [filterLegend, hiddenLegendTypes],
    );

    const shouldShowFilteredEmptyState =
        legendVisibilityState.hasHiddenTypes &&
        events.length > 0 &&
        visibleEvents.length === 0;
    const filterA11ySummary = getScheduleCalendarFilterA11ySummary({
        visibleEventCount: visibleEvents.length,
        totalEventCount: events.length,
        hiddenLegendTypeCount: legendVisibilityState.hiddenCount,
        totalLegendTypeCount: legendVisibilityState.totalCount,
    });
    const weekRangeLabel = formatScheduleCalendarWeekRange(weekDays);

    // The day view is a hard floor below `md`: seven columns on a phone are
    // unreadable, so a `widok=tydzien` URL opened on a narrow screen still gets
    // the day timeline. Above `md` the user's choice wins.
    //
    // Before mount `breakpointView` is null so both timelines render and CSS at
    // the `md` breakpoint hides the inactive one, keeping hydration
    // mismatch-free. `widok=dzien` needs no such fallback: it is known during
    // the server render, so only the day timeline is ever built.
    const isDayView = view === 'dzien';
    const showMobileView =
        isDayView || breakpointView === null || breakpointView === 'mobile';
    const showDesktopView =
        !isDayView && (breakpointView === null || breakpointView === 'desktop');

    const handleToggleLegendType = (type: string) => {
        void setHiddenTypes((previous) => {
            const resolved = resolveScheduleCalendarDefaultedHiddenTypes(
                previous ?? [],
                defaultHiddenTypes ?? [],
            );
            const next = new Set(resolved);
            if (next.has(type)) {
                next.delete(type);
            } else {
                next.add(type);
            }
            return serializeScheduleCalendarHiddenTypes(
                [...next],
                defaultHiddenTypes ?? [],
            );
        });
    };
    const handleShowAllLegendTypes = () => {
        void setHiddenTypes(
            serializeScheduleCalendarHiddenTypes([], defaultHiddenTypes ?? []),
        );
    };

    return (
        <div className="space-y-4">
            <ScheduleCalendarNavigation
                selectedDate={selectedDate}
                selectedDayLabel={formatScheduleCalendarDayLabel(selectedDay)}
                weekRangeLabel={weekRangeLabel}
                dateParamName={dateParamName}
                desktopStepDays={navigationStepDays}
                view={view}
                onSelectView={(nextView) => void setView(nextView)}
            />
            {/* The key sits above the grid, where the reader meets the colours
                it decodes (mockup `docs/design/02-kalendarz.html`). */}
            {legend?.length ? (
                <ScheduleCalendarLegend
                    legend={filterLegend}
                    patternLegend={patternLegend}
                    hiddenTypes={hiddenLegendTypes}
                    hiddenEventCount={Math.max(
                        events.length - visibleEvents.length,
                        0,
                    )}
                    onToggleType={handleToggleLegendType}
                    onShowAll={handleShowAllLegendTypes}
                />
            ) : null}
            {shouldShowFilteredEmptyState ? (
                <ScheduleCalendarFilteredEmptyState
                    hiddenCount={legendVisibilityState.hiddenCount}
                    totalCount={legendVisibilityState.totalCount}
                    onShowAll={handleShowAllLegendTypes}
                />
            ) : null}
            {showMobileView ? (
                <ScheduleCalendarMobileDayView
                    isBreakpointScoped={!isDayView}
                    selectedDay={selectedDay}
                    selectedDate={selectedDate}
                    events={selectedDayEvents}
                    occupancyEvents={selectedDayOccupancyEvents}
                    emptyTitle={emptyTitle}
                    emptyDescription={emptyDescription}
                    renderEventActions={renderEventActions}
                    renderEmptySlotAction={renderEmptySlotAction}
                    getEventDetails={getEventDetails}
                    filterA11ySummary={filterA11ySummary}
                    isEventEditable={isEventEditable}
                    onEventDraftChange={onEventDraftChange}
                />
            ) : null}
            {showDesktopView ? (
                <ScheduleCalendarDesktopWeekView
                    days={weekDays}
                    groupedEvents={groupedEvents}
                    occupancyGroupedEvents={occupancyGroupedEvents}
                    selectedDate={selectedDate}
                    renderEventActions={renderEventActions}
                    renderEmptySlotAction={renderEmptySlotAction}
                    getEventDetails={getEventDetails}
                    filterA11ySummary={filterA11ySummary}
                    isEventEditable={isEventEditable}
                    onEventDraftChange={onEventDraftChange}
                />
            ) : null}
        </div>
    );
};
