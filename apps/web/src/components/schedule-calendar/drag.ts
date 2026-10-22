import {
    SCHEDULE_CALENDAR_DAY_END_HOUR,
    SCHEDULE_CALENDAR_DAY_START_HOUR,
    SCHEDULE_CALENDAR_HOUR_HEIGHT_PX,
} from './constants';
import {
    formatScheduleCalendarMinutes,
    parseScheduleTimeToMinutes,
} from './time';
import type {
    ScheduleCalendarEvent,
    ScheduleCalendarEventDraft,
} from './types';

/** Pointer drag snaps lesson times to this granularity. */
export const SCHEDULE_CALENDAR_SNAP_MINUTES = 30;

/** A lesson can never be resized below this duration. */
export const SCHEDULE_CALENDAR_MIN_DURATION_MINUTES = 30;

/** Vertical pixels per timeline minute (one hour row / 60). */
export const SCHEDULE_CALENDAR_PX_PER_MINUTE =
    SCHEDULE_CALENDAR_HOUR_HEIGHT_PX / 60;

const DAY_START_MINUTES = SCHEDULE_CALENDAR_DAY_START_HOUR * 60;
const DAY_END_MINUTES = SCHEDULE_CALENDAR_DAY_END_HOUR * 60;

// Largest grid-aligned end strictly before midnight; the backend rejects 24:00.
const SCHEDULE_CALENDAR_LAST_END_MINUTES =
    DAY_END_MINUTES - SCHEDULE_CALENDAR_SNAP_MINUTES; // 1410 = 23:30

const EDITABLE_STATUSES = new Set(['scheduled', 'proposed']);

/** Converts a vertical pixel delta into timeline minutes (unsnapped). */
export const pixelsToMinutes = (deltaPx: number): number =>
    deltaPx / SCHEDULE_CALENDAR_PX_PER_MINUTE;

/** Rounds a minute delta to the nearest snap step. */
export const snapMinutes = (minutes: number): number =>
    Math.round(minutes / SCHEDULE_CALENDAR_SNAP_MINUTES) *
    SCHEDULE_CALENDAR_SNAP_MINUTES;

/** Whether the staff viewer may move/resize this event in v1. */
export const isScheduleCalendarEventEditable = (
    event: ScheduleCalendarEvent,
): boolean =>
    event.manageable === true &&
    typeof event.status === 'string' &&
    EDITABLE_STATUSES.has(event.status);

const clamp = (value: number, min: number, max: number): number =>
    Math.max(min, Math.min(value, max));

const buildDraft = <TEvent extends ScheduleCalendarEvent>(
    event: TEvent,
    mode: 'move' | 'resize',
    startMinutes: number,
    endMinutes: number,
): ScheduleCalendarEventDraft<TEvent> => ({
    event,
    mode,
    newStartTime: formatScheduleCalendarMinutes(startMinutes),
    newEndTime: formatScheduleCalendarMinutes(endMinutes),
});

/** Move: shift both ends by the snapped delta, clamped inside the day. */
export const buildMoveDraft = <TEvent extends ScheduleCalendarEvent>(
    event: TEvent,
    deltaPx: number,
): ScheduleCalendarEventDraft<TEvent> => {
    const startMinutes = parseScheduleTimeToMinutes(event.startTime);
    const endMinutes = parseScheduleTimeToMinutes(event.endTime);
    const duration = endMinutes - startMinutes;
    const rawDelta = snapMinutes(pixelsToMinutes(deltaPx));
    const maxStart = SCHEDULE_CALENDAR_LAST_END_MINUTES - duration;
    const nextStart = clamp(
        startMinutes + rawDelta,
        DAY_START_MINUTES,
        maxStart,
    );

    return buildDraft(event, 'move', nextStart, nextStart + duration);
};

/** Resize: move one edge by the snapped delta, keeping a 30min minimum. */
export const buildResizeDraft = <TEvent extends ScheduleCalendarEvent>(
    event: TEvent,
    edge: 'start' | 'end',
    deltaPx: number,
): ScheduleCalendarEventDraft<TEvent> => {
    const startMinutes = parseScheduleTimeToMinutes(event.startTime);
    const endMinutes = parseScheduleTimeToMinutes(event.endTime);
    const rawDelta = snapMinutes(pixelsToMinutes(deltaPx));

    if (edge === 'end') {
        const minEnd = startMinutes + SCHEDULE_CALENDAR_MIN_DURATION_MINUTES;
        const nextEnd = clamp(
            endMinutes + rawDelta,
            minEnd,
            SCHEDULE_CALENDAR_LAST_END_MINUTES,
        );
        return buildDraft(event, 'resize', startMinutes, nextEnd);
    }

    const maxStart = endMinutes - SCHEDULE_CALENDAR_MIN_DURATION_MINUTES;
    const nextStart = clamp(
        startMinutes + rawDelta,
        DAY_START_MINUTES,
        maxStart,
    );
    return buildDraft(event, 'resize', nextStart, endMinutes);
};
