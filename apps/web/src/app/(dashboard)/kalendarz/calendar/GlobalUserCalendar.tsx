'use client';

import { useMemo } from 'react';

import { ScheduleCalendar } from '@/components/schedule-calendar';

import { toLessonCalendarLegend } from '@/lib/calendar/event-adapter';

import { GlobalCalendarEventLink } from './GlobalCalendarEventLink';
import {
    getGlobalCalendarDefaultHiddenTypes,
    getGlobalCalendarEventHref,
    getGlobalScheduleCalendarEventDetails,
    globalCalendarLegendTones,
    toGlobalScheduleCalendarEvents,
    type GlobalScheduleCalendarEvent,
} from './global-calendar-adapter';
import type { UserCalendarRange } from './global-calendar-schemas';

interface GlobalUserCalendarProps {
    calendar: UserCalendarRange;
    selectedDay: Date;
    weekDays: readonly Date[];
    selectedDate: string;
}

export const GlobalUserCalendar = ({
    calendar,
    selectedDay,
    weekDays,
    selectedDate,
}: GlobalUserCalendarProps) => {
    const events = useMemo(
        () => toGlobalScheduleCalendarEvents(calendar.events),
        [calendar],
    );
    const legend = useMemo(
        () =>
            toLessonCalendarLegend(calendar.legend, globalCalendarLegendTones),
        [calendar],
    );
    const defaultHiddenTypes = useMemo(
        () => getGlobalCalendarDefaultHiddenTypes(calendar.legend),
        [calendar],
    );

    const renderEventActions = (event: GlobalScheduleCalendarEvent) => (
        <GlobalCalendarEventLink
            href={getGlobalCalendarEventHref(event)}
            label={
                event.sourceContextKind === 'course'
                    ? 'Otwórz w kursie'
                    : 'Otwórz w grafiku szkoły'
            }
        />
    );

    return (
        <ScheduleCalendar<GlobalScheduleCalendarEvent>
            selectedDay={selectedDay}
            weekDays={weekDays}
            selectedDate={selectedDate}
            events={events}
            legend={legend}
            defaultHiddenTypes={defaultHiddenTypes}
            emptyTitle="Brak zaplanowanych zajęć tego dnia"
            emptyDescription="Wybierz inny dzień albo umów jazdę w kursie."
            renderEventActions={renderEventActions}
            getEventDetails={getGlobalScheduleCalendarEventDetails}
        />
    );
};
