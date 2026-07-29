/** Search param storing hidden legend item types for reusable calendars. */
export const SCHEDULE_CALENDAR_HIDDEN_LEGEND_TYPES_PARAM_NAME =
    'ukryteTypyKalendarza';

/** Search param storing the calendar view chosen by the user. */
export const SCHEDULE_CALENDAR_VIEW_PARAM_NAME = 'widok';

/**
 * Views the user may switch between.
 *
 * Month is deliberately absent: an hour grid cannot show a month, so that view
 * needs its own component and a different shape of data, not a toggle here.
 */
export const SCHEDULE_CALENDAR_VIEW_PARAM_VALUES = [
    'dzien',
    'tydzien',
] as const;

/** First hour available in the day and week schedule grid. */
export const SCHEDULE_CALENDAR_DAY_START_HOUR = 0;

/** Last hour available in the day and week schedule grid. */
export const SCHEDULE_CALENDAR_DAY_END_HOUR = 24;

/** First hour shown after the timeline initializes its vertical scroll. */
export const SCHEDULE_CALENDAR_DEFAULT_VISIBLE_START_HOUR = 7;

/** Last hour intended to be visible in the default timeline viewport. */
export const SCHEDULE_CALENDAR_DEFAULT_VISIBLE_END_HOUR = 19;

/** Minutes between empty-cell create affordances on the calendar timeline. */
export const SCHEDULE_CALENDAR_EMPTY_SLOT_STEP_MINUTES = 30;

/** Default suggested range for create actions opened from an empty cell. */
export const SCHEDULE_CALENDAR_EMPTY_SLOT_DURATION_MINUTES = 90;

/**
 * Pixel height of one hour row.
 *
 * This value keeps short events readable while still making a full day usable on
 * laptop screens. Change it in one place if the global calendar density changes.
 */
export const SCHEDULE_CALENDAR_HOUR_HEIGHT_PX = 72;

/** Height of the sticky date header above the scrollable hour grid. */
export const SCHEDULE_CALENDAR_TIMELINE_HEADER_HEIGHT_PX = 65;

const SCHEDULE_CALENDAR_HOUR_COUNT =
    SCHEDULE_CALENDAR_DAY_END_HOUR - SCHEDULE_CALENDAR_DAY_START_HOUR + 1;

/** Hour labels displayed in the left rail of the desktop schedule grid. */
export const scheduleCalendarHours = Array.from(
    { length: SCHEDULE_CALENDAR_HOUR_COUNT },
    (_, index) => SCHEDULE_CALENDAR_DAY_START_HOUR + index,
);
