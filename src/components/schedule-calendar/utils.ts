import { formatScheduleCalendarDateParam } from './date';
import type {
    ScheduleCalendarEvent,
    ScheduleCalendarEventDetail,
} from './types';

/** Builds a stable key for event cards rendered in list and timeline modes. */
export const getScheduleCalendarEventKey = (
    event: ScheduleCalendarEvent,
): string => `${event.type}-${event.uuid}-${event.startsAt.toISOString()}`;

/** Groups events by their `yyyy-MM-dd` date string. */
export const groupScheduleCalendarEventsByDate = <
    TEvent extends ScheduleCalendarEvent,
>(
    events: readonly TEvent[],
): Map<string, TEvent[]> => {
    const grouped = new Map<string, TEvent[]>();

    for (const event of events) {
        const dateEvents = grouped.get(event.date) ?? [];
        dateEvents.push(event);
        grouped.set(event.date, dateEvents);
    }

    return grouped;
};

/** Reads events for a date from a grouped event map. */
export const getScheduleCalendarEventsForDate = <
    TEvent extends ScheduleCalendarEvent,
>(
    groupedEvents: Map<string, TEvent[]>,
    date: Date,
): TEvent[] => groupedEvents.get(formatScheduleCalendarDateParam(date)) ?? [];

/**
 * Returns default detail rows for event cards.
 *
 * Feature pages can override this with `getEventDetails` when their calendar
 * needs richer domain fields. The defaults cover the most common Drively case:
 * instructor name and an optional note.
 */
export const getDefaultScheduleCalendarEventDetails = (
    event: ScheduleCalendarEvent,
): ScheduleCalendarEventDetail[] => {
    const details: ScheduleCalendarEventDetail[] = [];

    if (event.instructorName) {
        details.push({ label: 'Instruktor', value: event.instructorName });
    }

    if (event.note) {
        details.push({
            label: 'Notatka',
            value: event.note,
            className: 'hidden md:flex',
        });
    }

    return details;
};
