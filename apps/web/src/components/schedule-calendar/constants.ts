export const SCHEDULE_CALENDAR_HIDDEN_LEGEND_TYPES_PARAM_NAME =
    'ukryteTypyKalendarza';

export const SCHEDULE_CALENDAR_VIEW_PARAM_NAME = 'widok';

/** Month is deliberately absent: an hour grid cannot show one, so it needs its own component. */
export const SCHEDULE_CALENDAR_VIEW_PARAM_VALUES = [
    'dzien',
    'tydzien',
] as const;

/** All three read models validate against this one list, so adding a tone is a single edit. */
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

/** Keeps short events readable while a full day still fits a laptop screen. */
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
