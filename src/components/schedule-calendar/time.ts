import {
    SCHEDULE_CALENDAR_DAY_END_HOUR,
    SCHEDULE_CALENDAR_DAY_START_HOUR,
    SCHEDULE_CALENDAR_HOUR_HEIGHT_PX,
} from './constants';
import type { ScheduleCalendarEvent } from './types';

const SCHEDULE_CALENDAR_DAY_START_MINUTES =
    SCHEDULE_CALENDAR_DAY_START_HOUR * 60;
const SCHEDULE_CALENDAR_DAY_END_MINUTES = SCHEDULE_CALENDAR_DAY_END_HOUR * 60;
const SCHEDULE_CALENDAR_DAY_MINUTES =
    SCHEDULE_CALENDAR_DAY_END_MINUTES - SCHEDULE_CALENDAR_DAY_START_MINUTES;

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

/** Returns event top offset as a percentage of the visible day. */
export const getScheduleCalendarEventTop = (
    event: ScheduleCalendarEvent,
): number => {
    const rawMinutes = parseScheduleTimeToMinutes(event.startTime);
    const clampedMinutes = Math.max(
        SCHEDULE_CALENDAR_DAY_START_MINUTES,
        Math.min(rawMinutes, SCHEDULE_CALENDAR_DAY_END_MINUTES),
    );

    return (
        ((clampedMinutes - SCHEDULE_CALENDAR_DAY_START_MINUTES) /
            SCHEDULE_CALENDAR_DAY_MINUTES) *
        100
    );
};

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

/** Returns the fixed body height used by the desktop timeline. */
export const getScheduleCalendarBodyHeight = (): number =>
    (SCHEDULE_CALENDAR_DAY_END_HOUR - SCHEDULE_CALENDAR_DAY_START_HOUR) *
    SCHEDULE_CALENDAR_HOUR_HEIGHT_PX;
