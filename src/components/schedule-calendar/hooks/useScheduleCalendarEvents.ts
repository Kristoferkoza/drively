'use client';

import { useMemo } from 'react';

import {
    getScheduleCalendarEventsForDate,
    groupScheduleCalendarEventsByDate,
} from '../utils';
import type { ScheduleCalendarEvent } from '../types';

/**
 * Prepares grouped calendar data for day and week views.
 *
 * This hook centralizes grouping so mobile and desktop views do not duplicate the
 * same map-building work. It also keeps future interaction code, such as range
 * selection, close to the derived calendar data it will need.
 */
export const useScheduleCalendarEvents = <
    TEvent extends ScheduleCalendarEvent,
>(
    events: readonly TEvent[],
    selectedDay: Date,
) => {
    const groupedEvents = useMemo(
        () => groupScheduleCalendarEventsByDate(events),
        [events],
    );
    const selectedDayEvents = useMemo(
        () => getScheduleCalendarEventsForDate(groupedEvents, selectedDay),
        [groupedEvents, selectedDay],
    );

    return { groupedEvents, selectedDayEvents };
};
