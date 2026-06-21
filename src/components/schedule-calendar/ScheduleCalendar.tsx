import type {
    ScheduleCalendarEvent,
    ScheduleCalendarLegendItem,
    ScheduleCalendarRenderOptions,
} from './types';
import {
    formatScheduleCalendarDayLabel,
    formatScheduleCalendarWeekRange,
} from './date';
import {
    getScheduleCalendarEventsForDate,
    groupScheduleCalendarEventsByDate,
} from './utils';
import { ScheduleCalendarDesktopWeekView } from './components/ScheduleCalendarDesktopWeekView';
import { ScheduleCalendarMobileDayView } from './components/ScheduleCalendarMobileDayView';
import { ScheduleCalendarNavigation } from './components/ScheduleCalendarNavigation';
import { ScheduleCalendarLegend } from './ScheduleCalendarLegend';

interface ScheduleCalendarProps<
    TEvent extends ScheduleCalendarEvent = ScheduleCalendarEvent,
> extends ScheduleCalendarRenderOptions<TEvent> {
    selectedDay: Date;
    weekDays: readonly Date[];
    selectedDate: string;
    events: readonly TEvent[];
    legend?: readonly ScheduleCalendarLegendItem[];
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
    emptyTitle,
    emptyDescription,
    dateParamName,
    navigationStepDays,
    renderEventActions,
    renderEmptySlotAction,
    getEventDetails,
}: ScheduleCalendarProps<TEvent>) => {
    const groupedEvents = groupScheduleCalendarEventsByDate(events);
    const selectedDayEvents = getScheduleCalendarEventsForDate(
        groupedEvents,
        selectedDay,
    );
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
            <ScheduleCalendarMobileDayView
                selectedDay={selectedDay}
                selectedDate={selectedDate}
                events={selectedDayEvents}
                emptyTitle={emptyTitle}
                emptyDescription={emptyDescription}
                renderEventActions={renderEventActions}
                renderEmptySlotAction={renderEmptySlotAction}
                getEventDetails={getEventDetails}
            />
            <ScheduleCalendarDesktopWeekView
                days={weekDays}
                groupedEvents={groupedEvents}
                selectedDate={selectedDate}
                renderEventActions={renderEventActions}
                renderEmptySlotAction={renderEmptySlotAction}
                getEventDetails={getEventDetails}
            />
            {legend?.length ? <ScheduleCalendarLegend legend={legend} /> : null}
        </div>
    );
};
