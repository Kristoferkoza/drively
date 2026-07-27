'use client';

import { useMemo } from 'react';

import { parseAsArrayOf, parseAsString, useQueryState } from 'nuqs';

import { ScheduleCalendarLegend } from './ScheduleCalendarLegend';
import { ScheduleCalendarDesktopWeekView } from './components/ScheduleCalendarDesktopWeekView';
import { ScheduleCalendarFilteredEmptyState } from './components/ScheduleCalendarFilteredEmptyState';
import { ScheduleCalendarMobileDayView } from './components/ScheduleCalendarMobileDayView';
import { ScheduleCalendarNavigation } from './components/ScheduleCalendarNavigation';
import { SCHEDULE_CALENDAR_HIDDEN_LEGEND_TYPES_PARAM_NAME } from './constants';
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
 * The component renders shared date navigation, a mobile day timeline, a desktop
 * week timeline and an optional bottom legend from the same normalized event
 * array. It is domain-agnostic: school, lesson, instructor or student calendars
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
    const activeView = useActiveScheduleCalendarView();
    const [rawHiddenTypes, setHiddenTypes] = useQueryState(
        legendFilterParamName,
        parseAsArrayOf(parseAsString).withDefault([]),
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
                legend ?? [],
            ),
        [resolvedRawHiddenTypes, legend],
    );

    const visibleEvents = useMemo(
        () =>
            filterScheduleCalendarEventsByHiddenLegendTypes(
                events,
                legend,
                hiddenLegendTypes,
            ),
        [events, legend, hiddenLegendTypes],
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
                legend ?? [],
                hiddenLegendTypes,
            ),
        [legend, hiddenLegendTypes],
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

    // Before mount `activeView` is null so both timelines render and CSS at the
    // `md` breakpoint hides the inactive one, keeping hydration mismatch-free.
    // After mount only the active timeline stays in the DOM.
    const showMobileView = activeView === null || activeView === 'mobile';
    const showDesktopView = activeView === null || activeView === 'desktop';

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
            />
            {shouldShowFilteredEmptyState ? (
                <ScheduleCalendarFilteredEmptyState
                    hiddenCount={legendVisibilityState.hiddenCount}
                    totalCount={legendVisibilityState.totalCount}
                    onShowAll={handleShowAllLegendTypes}
                />
            ) : null}
            {showMobileView ? (
                <ScheduleCalendarMobileDayView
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
            {legend?.length ? (
                <ScheduleCalendarLegend
                    legend={legend}
                    hiddenTypes={hiddenLegendTypes}
                    hiddenEventCount={Math.max(
                        events.length - visibleEvents.length,
                        0,
                    )}
                    onToggleType={handleToggleLegendType}
                    onShowAll={handleShowAllLegendTypes}
                />
            ) : null}
        </div>
    );
};
