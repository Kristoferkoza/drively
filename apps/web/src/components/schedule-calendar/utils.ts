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

const getPolishCountLabel = (
    count: number,
    singular: string,
    few: string,
    many: string,
): string => {
    const absoluteCount = Math.abs(count);
    const lastDigit = absoluteCount % 10;
    const lastTwoDigits = absoluteCount % 100;
    if (count === 1) {
        return `${count} ${singular}`;
    }

    if (
        lastDigit >= 2 &&
        lastDigit <= 4 &&
        (lastTwoDigits < 12 || lastTwoDigits > 14)
    ) {
        return `${count} ${few}`;
    }

    return `${count} ${many}`;
};

/** Formats visible event counts for screen-reader friendly calendar summaries. */
export const formatScheduleCalendarVisibleEventCount = (
    count: number,
): string =>
    getPolishCountLabel(
        count,
        'widoczny wpis',
        'widoczne wpisy',
        'widocznych wpisów',
    );

/** Formats the hidden event count shown next to active legend filters. */
export const formatScheduleCalendarHiddenEventBadge = (count: number): string =>
    `Ukryto ${getPolishCountLabel(count, 'wpis', 'wpisy', 'wpisów')}`;

/** Formats hidden event counts for screen-reader friendly calendar summaries. */
export const formatScheduleCalendarHiddenEventCount = (count: number): string =>
    getPolishCountLabel(
        count,
        'wpis ukryty filtrami legendy',
        'wpisy ukryte filtrami legendy',
        'wpisów ukrytych filtrami legendy',
    );

interface ScheduleCalendarDayA11yLabelInput {
    dayLabel: string;
    visibleEventCount: number;
    totalEventCount: number;
}

/** Builds a concise day label that includes hidden events when legend filters apply. */
export const getScheduleCalendarDayA11yLabel = ({
    dayLabel,
    visibleEventCount,
    totalEventCount,
}: ScheduleCalendarDayA11yLabelInput): string => {
    const hiddenEventCount = Math.max(totalEventCount - visibleEventCount, 0);
    const visibleLabel =
        formatScheduleCalendarVisibleEventCount(visibleEventCount);

    if (hiddenEventCount === 0) {
        return `${dayLabel}, ${visibleLabel}`;
    }

    return `${dayLabel}, ${visibleLabel}, ${formatScheduleCalendarHiddenEventCount(
        hiddenEventCount,
    )}`;
};

interface ScheduleCalendarFilterA11ySummaryInput {
    visibleEventCount: number;
    totalEventCount: number;
    hiddenLegendTypeCount: number;
    totalLegendTypeCount: number;
}

/** Describes active legend filters for screen readers without adding visual noise. */
export const getScheduleCalendarFilterA11ySummary = ({
    visibleEventCount,
    totalEventCount,
    hiddenLegendTypeCount,
    totalLegendTypeCount,
}: ScheduleCalendarFilterA11ySummaryInput): string | undefined => {
    if (hiddenLegendTypeCount <= 0 || totalLegendTypeCount <= 0) {
        return undefined;
    }

    const visibleLegendTypeCount = Math.max(
        totalLegendTypeCount - hiddenLegendTypeCount,
        0,
    );
    const hiddenEventCount = Math.max(totalEventCount - visibleEventCount, 0);

    return `Filtry legendy są aktywne. Widoczne typy: ${visibleLegendTypeCount} z ${totalLegendTypeCount}. ${formatScheduleCalendarVisibleEventCount(
        visibleEventCount,
    )} z ${totalEventCount}. ${formatScheduleCalendarHiddenEventCount(
        hiddenEventCount,
    )}.`;
};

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
 * Token stored in the legend-filter URL param to mean "nothing hidden" in
 * calendars that hide some layers by default. Without it, an empty param is
 * indistinguishable from the default-hidden view, so revealing everything could
 * not be persisted across a reload.
 */
export const SCHEDULE_CALENDAR_SHOW_ALL_TOKEN = '__pokaz_wszystko__';

/** Resolves the raw URL param into the effective hidden-type set. */
export const resolveScheduleCalendarDefaultedHiddenTypes = (
    rawHiddenTypes: readonly string[],
    defaultHiddenTypes: readonly string[],
): string[] => {
    if (rawHiddenTypes.includes(SCHEDULE_CALENDAR_SHOW_ALL_TOKEN)) return [];
    if (rawHiddenTypes.length === 0) return [...defaultHiddenTypes];
    return [...rawHiddenTypes];
};

/** Serializes the next hidden-type set back into a URL-storable value. */
export const serializeScheduleCalendarHiddenTypes = (
    nextHiddenTypes: readonly string[],
    defaultHiddenTypes: readonly string[],
): string[] | null => {
    if (nextHiddenTypes.length > 0) return [...nextHiddenTypes];
    return defaultHiddenTypes.length > 0
        ? [SCHEDULE_CALENDAR_SHOW_ALL_TOKEN]
        : null;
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
    schoolName: event.schoolName,
    roleLabel: event.roleLabel,
    sourceLabel: event.sourceLabel,
    manageable: event.manageable,
    isBlocking: event.isBlocking,
    visualRole: event.visualRole,
});
