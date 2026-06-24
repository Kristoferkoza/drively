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
import {
    filterScheduleCalendarEventsByHiddenLegendTypes,
    getScheduleCalendarEventsForDate,
    getScheduleCalendarFilterA11ySummary,
    getScheduleCalendarLegendVisibilityState,
    groupScheduleCalendarEventsByDate,
} from './utils';

interface ScheduleCalendarProps<
    TEvent extends ScheduleCalendarEvent = ScheduleCalendarEvent,
> extends ScheduleCalendarRenderOptions<TEvent> {
    selectedDay: Date;
    weekDays: readonly Date[];
    selectedDate: string;
    events: readonly TEvent[];
    legend?: readonly ScheduleCalendarLegendItem[];
    hiddenLegendTypes?: readonly string[];
    legendFilterParamName?: string;
    emptyTitle?: string;
    emptyDescription?: string;
    dateParamName?: string;
    navigationStepDays?: number;
}

/**
 * Reusable responsive schedule calendar.
 *
 * The component renders shared date navigation, a mobile day timeline, a
 * desktop week timeline and an optional bottom legend from the same normalized
 * event array. It is
 * domain-agnostic: school, lesson, instructor or future vehicle calendars can
 * reuse it by passing events that follow the `ScheduleCalendarEvent` contract
 * and optional render hooks for feature-specific actions.
 */
export const ScheduleCalendar = <
    TEvent extends ScheduleCalendarEvent = ScheduleCalendarEvent,
>({
    selectedDay,
    weekDays,
    selectedDate,
    events,
    legend,
    hiddenLegendTypes,
    legendFilterParamName = SCHEDULE_CALENDAR_HIDDEN_LEGEND_TYPES_PARAM_NAME,
    emptyTitle,
    emptyDescription,
    dateParamName,
    navigationStepDays,
    renderEventActions,
    renderEmptySlotAction,
    getEventDetails,
}: ScheduleCalendarProps<TEvent>) => {
    const visibleEvents = filterScheduleCalendarEventsByHiddenLegendTypes(
        events,
        legend,
        hiddenLegendTypes,
    );
    const groupedEvents = groupScheduleCalendarEventsByDate(visibleEvents);
    const occupancyGroupedEvents = groupScheduleCalendarEventsByDate(events);
    const selectedDayEvents = getScheduleCalendarEventsForDate(
        groupedEvents,
        selectedDay,
    );
    const selectedDayOccupancyEvents = getScheduleCalendarEventsForDate(
        occupancyGroupedEvents,
        selectedDay,
    );
    const legendVisibilityState = getScheduleCalendarLegendVisibilityState(
        legend ?? [],
        hiddenLegendTypes,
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
                    filterParamName={legendFilterParamName}
                    hiddenCount={legendVisibilityState.hiddenCount}
                    totalCount={legendVisibilityState.totalCount}
                />
            ) : null}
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
            />
            <ScheduleCalendarDesktopWeekView
                days={weekDays}
                groupedEvents={groupedEvents}
                occupancyGroupedEvents={occupancyGroupedEvents}
                selectedDate={selectedDate}
                renderEventActions={renderEventActions}
                renderEmptySlotAction={renderEmptySlotAction}
                getEventDetails={getEventDetails}
                filterA11ySummary={filterA11ySummary}
            />
            {legend?.length ? (
                <ScheduleCalendarLegend
                    legend={legend}
                    hiddenTypes={hiddenLegendTypes}
                    filterParamName={legendFilterParamName}
                />
            ) : null}
        </div>
    );
};
