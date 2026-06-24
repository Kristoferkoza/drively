import { formatScheduleCalendarDateParam } from './date';
import type {
    ScheduleCalendarEvent,
    ScheduleCalendarEventDetail,
    ScheduleCalendarEventSummary,
    ScheduleCalendarLegendItem,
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

/** Returns event types controlled by one legend item. */
export const getScheduleCalendarLegendItemEventTypes = (
    item: ScheduleCalendarLegendItem,
): readonly string[] => item.eventTypes ?? [item.type];

const getScheduleCalendarFilterParamValues = (
    value: string | readonly string[] | undefined,
): string[] => {
    const rawValues = Array.isArray(value) ? value : value ? [value] : [];

    return rawValues
        .flatMap((rawValue) => rawValue.split(','))
        .map((rawValue) => rawValue.trim())
        .filter(Boolean);
};

/**
 * Normalizes hidden legend filter values from a route search param.
 *
 * The shared calendar stores hidden legend item identifiers in the URL instead
 * of visible identifiers. That keeps the default route clean: no filter param
 * means every legend item is visible, while hiding all items is represented by
 * listing all legend item types.
 */
export const getScheduleCalendarHiddenLegendTypes = (
    value: string | readonly string[] | undefined,
    legend: readonly ScheduleCalendarLegendItem[],
): string[] => {
    const hiddenParamValues = new Set(
        getScheduleCalendarFilterParamValues(value),
    );

    return legend
        .map((item) => item.type)
        .filter((type) => hiddenParamValues.has(type));
};

export interface ScheduleCalendarLegendVisibilityState {
    totalCount: number;
    visibleCount: number;
    hiddenCount: number;
    hasHiddenTypes: boolean;
    areAllTypesHidden: boolean;
}

/** Returns normalized counts for reusable legend filter feedback. */
export const getScheduleCalendarLegendVisibilityState = (
    legend: readonly ScheduleCalendarLegendItem[],
    hiddenLegendTypes: readonly string[] | undefined,
): ScheduleCalendarLegendVisibilityState => {
    const hiddenLegendTypeSet = new Set(hiddenLegendTypes);
    const hiddenCount = legend.filter((item) =>
        hiddenLegendTypeSet.has(item.type),
    ).length;
    const totalCount = legend.length;
    const visibleCount = totalCount - hiddenCount;

    return {
        totalCount,
        visibleCount,
        hiddenCount,
        hasHiddenTypes: hiddenCount > 0,
        areAllTypesHidden: totalCount > 0 && visibleCount === 0,
    };
};

/** Filters timeline events by currently hidden legend items. */
export const filterScheduleCalendarEventsByHiddenLegendTypes = <
    TEvent extends ScheduleCalendarEvent,
>(
    events: readonly TEvent[],
    legend: readonly ScheduleCalendarLegendItem[] | undefined,
    hiddenLegendTypes: readonly string[] | undefined,
): TEvent[] => {
    if (!legend?.length || !hiddenLegendTypes?.length) {
        return [...events];
    }

    const hiddenLegendTypeSet = new Set(hiddenLegendTypes);
    const hiddenEventTypes = new Set(
        legend
            .filter((item) => hiddenLegendTypeSet.has(item.type))
            .flatMap((item) => getScheduleCalendarLegendItemEventTypes(item)),
    );

    if (hiddenEventTypes.size === 0) {
        return [...events];
    }

    return events.filter((event) => !hiddenEventTypes.has(event.type));
};

/**
 * Returns default detail rows for event cards.
 *
 * Feature pages can override this with `getEventDetails` when their calendar
 * needs richer domain fields. The defaults cover the most common Drively case:
 * instructor name. Notes are displayed as a dedicated section in the details
 * sheet.
 */
export const getDefaultScheduleCalendarEventDetails = (
    event: ScheduleCalendarEvent,
): ScheduleCalendarEventDetail[] => {
    const details: ScheduleCalendarEventDetail[] = [];

    if (event.instructorName) {
        details.push({ label: 'Instruktor', value: event.instructorName });
    }

    return details;
};

/**
 * Converts a full event into a string-only summary for client overlays.
 *
 * The timeline uses Date instances to calculate placement, but the details sheet
 * only needs labels and copy. Keeping the sheet payload serializable prevents
 * accidental leakage of server-only data across the client component boundary.
 */
export const getScheduleCalendarEventSummary = (
    event: ScheduleCalendarEvent,
): ScheduleCalendarEventSummary => ({
    uuid: event.uuid,
    type: event.type,
    date: event.date,
    startTime: event.startTime,
    endTime: event.endTime,
    title: event.title,
    subtitle: event.subtitle,
    kindLabel: event.kindLabel,
    status: event.status,
    statusLabel: event.statusLabel,
    tone: event.tone,
    note: event.note,
    instructorName: event.instructorName,
    isBlocking: event.isBlocking,
    visualRole: event.visualRole,
});
