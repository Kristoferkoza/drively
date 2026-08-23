export const SCHEDULE_CALENDAR_HIDDEN_LEGEND_TYPES_PARAM_NAME =
    'ukryteTypyKalendarza';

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

/**
 * Semantic tones the calendar knows how to draw.
 *
 * Every Drively calendar endpoint picks the tone server-side, so all three read
 * models validate against this one list instead of repeating the enum. Adding a
 * tone here is the only edit needed for the schema, the type and the styles.
 */
export const SCHEDULE_CALENDAR_EVENT_TONES = [
    'primary',
    'secondary',
    'success',
    'warning',
    'destructive',
    'muted',
    'info',
] as const;

export const SCHEDULE_CALENDAR_DAY_START_HOUR = 0;

export const SCHEDULE_CALENDAR_DAY_END_HOUR = 24;

export const SCHEDULE_CALENDAR_DEFAULT_VISIBLE_START_HOUR = 7;

export const SCHEDULE_CALENDAR_DEFAULT_VISIBLE_END_HOUR = 19;

export const SCHEDULE_CALENDAR_EMPTY_SLOT_STEP_MINUTES = 30;

export const SCHEDULE_CALENDAR_EMPTY_SLOT_DURATION_MINUTES = 90;

/**
 * Pixel height of one hour row.
 *
 * This value keeps short events readable while still making a full day usable on
 * laptop screens. Change it in one place if the global calendar density changes.
 */
export const SCHEDULE_CALENDAR_HOUR_HEIGHT_PX = 72;

export const SCHEDULE_CALENDAR_TIMELINE_HEADER_HEIGHT_PX = 65;

// A floor, not the target: short enough that even a small laptop window
// still shows a handful of hours before the grid's own scrollbar (legitimate
// for a table-shaped region, DESIGN.md rule A3) takes over.
export const SCHEDULE_CALENDAR_MIN_TIMELINE_HEIGHT_PX = 320;

export const SCHEDULE_CALENDAR_TIMELINE_BOTTOM_MARGIN_PX = 24;

const SCHEDULE_CALENDAR_HOUR_COUNT =
    SCHEDULE_CALENDAR_DAY_END_HOUR - SCHEDULE_CALENDAR_DAY_START_HOUR + 1;

export const scheduleCalendarHours = Array.from(
    { length: SCHEDULE_CALENDAR_HOUR_COUNT },
    (_, index) => SCHEDULE_CALENDAR_DAY_START_HOUR + index,
);
