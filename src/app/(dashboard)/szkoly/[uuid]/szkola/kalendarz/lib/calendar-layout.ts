import type { SchoolCalendarEvent } from '../../../lib/calendar-schemas';

export const CALENDAR_DAY_START_HOUR = 6;
export const CALENDAR_DAY_END_HOUR = 22;
export const CALENDAR_HOUR_HEIGHT_PX = 72;

const CALENDAR_DAY_START_MINUTES = CALENDAR_DAY_START_HOUR * 60;
const CALENDAR_DAY_END_MINUTES = CALENDAR_DAY_END_HOUR * 60;
const CALENDAR_DAY_MINUTES =
    CALENDAR_DAY_END_MINUTES - CALENDAR_DAY_START_MINUTES;

export const calendarHours = Array.from(
    { length: CALENDAR_DAY_END_HOUR - CALENDAR_DAY_START_HOUR + 1 },
    (_, index) => CALENDAR_DAY_START_HOUR + index,
);

const parseTimeToMinutes = (value: string): number => {
    const [hour, minute] = value.split(':').map(Number);
    if (hour === undefined || minute === undefined) return 0;
    return hour * 60 + minute;
};

export const getCalendarEventTop = (event: SchoolCalendarEvent): number => {
    const rawMinutes = parseTimeToMinutes(event.startTime);
    const clampedMinutes = Math.max(
        CALENDAR_DAY_START_MINUTES,
        Math.min(rawMinutes, CALENDAR_DAY_END_MINUTES),
    );

    return (
        ((clampedMinutes - CALENDAR_DAY_START_MINUTES) /
            CALENDAR_DAY_MINUTES) *
        100
    );
};

export const getCalendarEventHeight = (
    event: SchoolCalendarEvent,
): number => {
    const startMinutes = Math.max(
        CALENDAR_DAY_START_MINUTES,
        parseTimeToMinutes(event.startTime),
    );
    const endMinutes = Math.min(
        CALENDAR_DAY_END_MINUTES,
        parseTimeToMinutes(event.endTime),
    );
    const durationMinutes = Math.max(30, endMinutes - startMinutes);

    return (durationMinutes / CALENDAR_DAY_MINUTES) * 100;
};

export const getCalendarBodyHeight = (): number =>
    (CALENDAR_DAY_END_HOUR - CALENDAR_DAY_START_HOUR) *
    CALENDAR_HOUR_HEIGHT_PX;
