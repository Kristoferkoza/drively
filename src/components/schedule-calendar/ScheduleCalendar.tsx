import type {
    ScheduleCalendarEvent,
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

interface ScheduleCalendarProps<
    TEvent extends ScheduleCalendarEvent = ScheduleCalendarEvent,
> extends ScheduleCalendarRenderOptions<TEvent> {
    selectedDay: Date;
    weekDays: readonly Date[];
    selectedDate: string;
    events: readonly TEvent[];
    emptyTitle?: string;
    emptyDescription?: string;
    dateParamName?: string;
    navigationStepDays?: number;
}

/**
 * Reusable responsive schedule calendar.
 *
 * The component renders shared date navigation, a mobile day list and a desktop
 * week timeline from the same normalized event array. It is intentionally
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
    emptyTitle,
    emptyDescription,
    dateParamName,
    navigationStepDays,
    renderEventActions,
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
                stepDays={navigationStepDays}
            />
            <ScheduleCalendarMobileDayView
                selectedDay={selectedDay}
                events={selectedDayEvents}
                emptyTitle={emptyTitle}
                emptyDescription={emptyDescription}
                renderEventActions={renderEventActions}
                getEventDetails={getEventDetails}
            />
            <ScheduleCalendarDesktopWeekView
                days={weekDays}
                groupedEvents={groupedEvents}
                selectedDate={selectedDate}
                renderEventActions={renderEventActions}
                getEventDetails={getEventDetails}
            />
        </div>
    );
};
