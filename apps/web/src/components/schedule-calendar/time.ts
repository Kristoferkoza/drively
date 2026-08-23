import {
    SCHEDULE_CALENDAR_DAY_END_HOUR,
    SCHEDULE_CALENDAR_DAY_START_HOUR,
    SCHEDULE_CALENDAR_DEFAULT_VISIBLE_END_HOUR,
    SCHEDULE_CALENDAR_DEFAULT_VISIBLE_START_HOUR,
    SCHEDULE_CALENDAR_EMPTY_SLOT_DURATION_MINUTES,
    SCHEDULE_CALENDAR_EMPTY_SLOT_STEP_MINUTES,
    SCHEDULE_CALENDAR_HOUR_HEIGHT_PX,
    SCHEDULE_CALENDAR_MIN_TIMELINE_HEIGHT_PX,
    SCHEDULE_CALENDAR_TIMELINE_BOTTOM_MARGIN_PX,
    SCHEDULE_CALENDAR_TIMELINE_HEADER_HEIGHT_PX,
} from './constants';
import type { ScheduleCalendarEvent } from './types';

const SCHEDULE_CALENDAR_DAY_START_MINUTES =
    SCHEDULE_CALENDAR_DAY_START_HOUR * 60;
const SCHEDULE_CALENDAR_DAY_END_MINUTES = SCHEDULE_CALENDAR_DAY_END_HOUR * 60;
const SCHEDULE_CALENDAR_DAY_MINUTES =
    SCHEDULE_CALENDAR_DAY_END_MINUTES - SCHEDULE_CALENDAR_DAY_START_MINUTES;

export interface ScheduleCalendarEmptySlotRange {
    startMinutes: number;
    endMinutes: number;
    visualEndMinutes: number;
    startTime: string;
    endTime: string;
}

/**
 * Converts `HH:mm` into minutes since midnight.
 *
 * Invalid values resolve to the start of the visible day. The calendar should
 * remain renderable even when the backend sends a malformed time for one event.
 */
export const parseScheduleTimeToMinutes = (value: string): number => {
    const [hour, minute] = value.split(':').map(Number);
    if (hour === undefined || minute === undefined) {
        return SCHEDULE_CALENDAR_DAY_START_MINUTES;
    }

    return hour * 60 + minute;
};

/** Formats minutes since midnight as an `HH:mm` time label. */
export const formatScheduleCalendarMinutes = (minutes: number): string => {
    const hour = Math.floor(minutes / 60);
    const minute = minutes % 60;

    return `${String(hour).padStart(2, '0')}:${String(minute).padStart(
        2,
        '0',
    )}`;
};

/** Returns a top offset percentage for a minute value in the visible day. */
export const getScheduleCalendarMinuteTop = (minutes: number): number => {
    const clampedMinutes = Math.max(
        SCHEDULE_CALENDAR_DAY_START_MINUTES,
        Math.min(minutes, SCHEDULE_CALENDAR_DAY_END_MINUTES),
    );

    return (
        ((clampedMinutes - SCHEDULE_CALENDAR_DAY_START_MINUTES) /
            SCHEDULE_CALENDAR_DAY_MINUTES) *
        100
    );
};

/** Returns event top offset as a percentage of the visible day. */
export const getScheduleCalendarEventTop = (
    event: ScheduleCalendarEvent,
): number =>
    getScheduleCalendarMinuteTop(parseScheduleTimeToMinutes(event.startTime));

/** Returns event height as a percentage of the visible day. */
export const getScheduleCalendarEventHeight = (
    event: ScheduleCalendarEvent,
): number => {
    const startMinutes = Math.max(
        SCHEDULE_CALENDAR_DAY_START_MINUTES,
        parseScheduleTimeToMinutes(event.startTime),
    );
    const endMinutes = Math.min(
        SCHEDULE_CALENDAR_DAY_END_MINUTES,
        parseScheduleTimeToMinutes(event.endTime),
    );
    const durationMinutes = Math.max(30, endMinutes - startMinutes);

    return (durationMinutes / SCHEDULE_CALENDAR_DAY_MINUTES) * 100;
};

/** Returns the fixed body height used by the full schedule timeline. */
export const getScheduleCalendarBodyHeight = (): number =>
    (SCHEDULE_CALENDAR_DAY_END_HOUR - SCHEDULE_CALENDAR_DAY_START_HOUR) *
    SCHEDULE_CALENDAR_HOUR_HEIGHT_PX;

/** Returns the initial vertical scroll offset for the default visible range. */
export const getScheduleCalendarInitialScrollTop = (): number =>
    (SCHEDULE_CALENDAR_DEFAULT_VISIBLE_START_HOUR -
        SCHEDULE_CALENDAR_DAY_START_HOUR) *
    SCHEDULE_CALENDAR_HOUR_HEIGHT_PX;

/**
 * Returns the default viewport height for the scrollable timeline shell,
 * used only until the browser can measure the real one.
 */
export const getScheduleCalendarTimelineViewportHeight = (): number =>
    SCHEDULE_CALENDAR_TIMELINE_HEADER_HEIGHT_PX +
    (SCHEDULE_CALENDAR_DEFAULT_VISIBLE_END_HOUR -
        SCHEDULE_CALENDAR_DEFAULT_VISIBLE_START_HOUR) *
        SCHEDULE_CALENDAR_HOUR_HEIGHT_PX;

/**
 * Returns the timeline's max-height from the space actually available below
 * its own top offset, clamped to a floor (QA-DESIGN-034: a fixed height
 * scrolled the page and the grid at once on short windows, and left dead
 * space on tall ones).
 */
export const getScheduleCalendarResponsiveTimelineHeight = (
    topOffsetPx: number,
    viewportHeightPx: number,
): number =>
    Math.max(
        viewportHeightPx -
            topOffsetPx -
            SCHEDULE_CALENDAR_TIMELINE_BOTTOM_MARGIN_PX,
        SCHEDULE_CALENDAR_MIN_TIMELINE_HEIGHT_PX,
    );

/** Returns empty-cell ranges offered by the timeline create layer. */
export const getScheduleCalendarEmptySlotRanges =
    (): ScheduleCalendarEmptySlotRange[] => {
        const latestCreateEndMinutes =
            SCHEDULE_CALENDAR_DAY_END_MINUTES -
            SCHEDULE_CALENDAR_EMPTY_SLOT_STEP_MINUTES;
        const latestStartMinutes =
            latestCreateEndMinutes -
            SCHEDULE_CALENDAR_EMPTY_SLOT_DURATION_MINUTES;
        const ranges: ScheduleCalendarEmptySlotRange[] = [];

        for (
            let startMinutes = SCHEDULE_CALENDAR_DAY_START_MINUTES;
            startMinutes <= latestStartMinutes;
            startMinutes += SCHEDULE_CALENDAR_EMPTY_SLOT_STEP_MINUTES
        ) {
            const endMinutes =
                startMinutes + SCHEDULE_CALENDAR_EMPTY_SLOT_DURATION_MINUTES;
            const visualEndMinutes = Math.min(
                startMinutes + SCHEDULE_CALENDAR_EMPTY_SLOT_STEP_MINUTES,
                SCHEDULE_CALENDAR_DAY_END_MINUTES,
            );

            ranges.push({
                startMinutes,
                endMinutes,
                visualEndMinutes,
                startTime: formatScheduleCalendarMinutes(startMinutes),
                endTime: formatScheduleCalendarMinutes(endMinutes),
            });
        }

        return ranges;
    };
