/** First hour displayed by the day and week schedule grid. */
export const SCHEDULE_CALENDAR_DAY_START_HOUR = 6;

/** Last hour displayed by the day and week schedule grid. */
export const SCHEDULE_CALENDAR_DAY_END_HOUR = 22;

/** Minutes between empty-cell create affordances on the calendar timeline. */
export const SCHEDULE_CALENDAR_EMPTY_SLOT_STEP_MINUTES = 30;

/** Default suggested range for create actions opened from an empty cell. */
export const SCHEDULE_CALENDAR_EMPTY_SLOT_DURATION_MINUTES = 60;

/**
 * Pixel height of one hour row.
 *
 * This value keeps short events readable while still making a full day usable on
 * laptop screens. Change it in one place if the global calendar density changes.
 */
export const SCHEDULE_CALENDAR_HOUR_HEIGHT_PX = 72;

const SCHEDULE_CALENDAR_HOUR_COUNT =
    SCHEDULE_CALENDAR_DAY_END_HOUR - SCHEDULE_CALENDAR_DAY_START_HOUR + 1;

/** Hour labels displayed in the left rail of the desktop schedule grid. */
export const scheduleCalendarHours = Array.from(
    { length: SCHEDULE_CALENDAR_HOUR_COUNT },
    (_, index) => SCHEDULE_CALENDAR_DAY_START_HOUR + index,
);
