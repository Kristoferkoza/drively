import type { ScheduleCalendarEventDraft } from '@/components/schedule-calendar';

import type { AvailabilityDateException } from '@/lib/availability';
import {
    WEEKDAYS,
    timeToMinutes,
    type DayOfWeek,
    type WeeklyAvailability,
} from '@/lib/time';

import type { SchoolCalendarEvent } from '../../lib/schemas/calendar';

interface ScheduleDateExceptionPayload {
    date: string;
    from: string;
    to: string;
    isAvailable: boolean;
    note: string;
}

export type ScheduleDragFamily =
    'lesson' | 'bookableSlot' | 'weeklySchedule' | 'dateException';

/** Which confirmation a dragged event goes to; an availability splits by where it was stored. */
export const getDragFamily = (
    event: Pick<SchoolCalendarEvent, 'type' | 'source'>,
): ScheduleDragFamily => {
    switch (event.type) {
        case 'lesson':
            return 'lesson';
        case 'bookable_slot':
            return 'bookableSlot';
        case 'availability_segment':
            return event.source === 'availability_exception'
                ? 'dateException'
                : 'weeklySchedule';
        default: {
            const _exhaustive: never = event.type;
            return _exhaustive;
        }
    }
};

// new Date(`${date}T00:00:00`).getDay() => 0=Sunday..6=Saturday
const JS_DAY_TO_WEEKDAY: readonly DayOfWeek[] = [
    'SUNDAY',
    'MONDAY',
    'TUESDAY',
    'WEDNESDAY',
    'THURSDAY',
    'FRIDAY',
    'SATURDAY',
];

// `getDay()` is 0-6 and the table has seven entries.
const weekdayOf = (date: string): DayOfWeek =>
    JS_DAY_TO_WEEKDAY[new Date(`${date}T00:00:00`).getDay()]!;

interface TimeSpan {
    from: string;
    to: string;
}

/** Endpoints are reused verbatim, so no reformatting; touching or degenerate pieces are dropped. */
const subtractSpan = (a: TimeSpan, b: TimeSpan): TimeSpan[] => {
    const a1 = timeToMinutes(a.from);
    const a2 = timeToMinutes(a.to);
    const b1 = timeToMinutes(b.from);
    const b2 = timeToMinutes(b.to);
    const parts: TimeSpan[] = [];
    // Left remnant: a ∩ (-∞, b.from) = [a.from, min(a.to, b.from)]
    if (a1 < a2 && a1 < b1) {
        parts.push({ from: a.from, to: b1 < a2 ? b.from : a.to });
    }
    // Right remnant: a ∩ (b.to, +∞) = [max(a.from, b.to), a.to]
    if (a1 < a2 && b2 < a2) {
        parts.push({ from: b2 > a1 ? b.to : a.from, to: a.to });
    }
    return parts;
};

/** True when this is the instructor's own weekly-derived availability block. */
export const isOwnWeeklyScheduleEditable = (
    event: Pick<
        SchoolCalendarEvent,
        | 'type'
        | 'date'
        | 'startTime'
        | 'endTime'
        | 'isBlocking'
        | 'instructorUuid'
    >,
    ctx: { selfScoped: boolean; weeklyAvailability: WeeklyAvailability | null },
): boolean => {
    if (
        !ctx.selfScoped ||
        !ctx.weeklyAvailability ||
        event.type !== 'availability_segment' ||
        // A blocking segment is excluded up front, so one that coincidentally
        // shares a weekly range's hours is never treated as that weekly block.
        // The drag can only apply to a whole stored range, never a slice.
        event.isBlocking !== false ||
        // A school-level segment (instructorUuid: null) is never this
        // instructor's own schedule, even when the hours coincide.
        event.instructorUuid === null
    ) {
        return false;
    }
    const day = ctx.weeklyAvailability[weekdayOf(event.date)];
    return (
        day.enabled &&
        day.ranges.some(
            (range) =>
                range.from === event.startTime && range.to === event.endTime,
        )
    );
};

/** The weekly grid with the dragged weekday range replaced, for "every week". */
export const buildWeeklyScheduleDragSubmission = ({
    draft,
    weeklyAvailability,
}: {
    draft: ScheduleCalendarEventDraft;
    weeklyAvailability: WeeklyAvailability;
}): WeeklyAvailability => {
    const { event, newStartTime, newEndTime } = draft;
    const weekday = weekdayOf(event.date);
    // eslint-disable-next-line security/detect-object-injection -- weekday is a typed DayOfWeek derived from the event date; not user-controlled
    const day = weeklyAvailability[weekday];
    const ranges = day.ranges.map((range) =>
        range.from === event.startTime && range.to === event.endTime
            ? { from: newStartTime, to: newEndTime }
            : range,
    );
    return { ...weeklyAvailability, [weekday]: { ...day, ranges } };
};

// "This week only" sends just the delta against the weekly base for this date, so
// the exceptions never overlap (the backend rejects overlapping ranges): the
// vacated part becomes a closure, the gained part an extra.
export const buildOneTimeScheduleDragSubmission = ({
    draft,
}: {
    draft: ScheduleCalendarEventDraft;
}): ScheduleDateExceptionPayload[] => {
    const { event, newStartTime, newEndTime } = draft;
    const original: TimeSpan = { from: event.startTime, to: event.endTime };
    const next: TimeSpan = { from: newStartTime, to: newEndTime };
    return [
        ...subtractSpan(original, next).map((span) => ({
            date: event.date,
            from: span.from,
            to: span.to,
            isAvailable: false,
            note: '',
        })),
        ...subtractSpan(next, original).map((span) => ({
            date: event.date,
            from: span.from,
            to: span.to,
            isAvailable: true,
            note: '',
        })),
    ];
};

// One of the instructor's own date-exception blocks; a weekly-derived one goes
// through `isOwnWeeklyScheduleEditable`. The match is against the loaded
// exception, or dragging a narrowed fragment would delete the whole thing.
export const isOwnDateExceptionEditable = (
    event: Pick<
        SchoolCalendarEvent,
        'uuid' | 'type' | 'source' | 'startTime' | 'endTime'
    >,
    ctx: {
        selfScoped: boolean;
        dateExceptions: AvailabilityDateException[];
    },
): boolean =>
    ctx.selfScoped &&
    event.source === 'availability_exception' &&
    event.type === 'availability_segment' &&
    ctx.dateExceptions.some(
        (exception) =>
            exception.uuid === event.uuid &&
            exception.from === event.startTime &&
            exception.to === event.endTime,
    );

/**
 * The instructor's own schedule as their calendar draws it. Their own hours are the
 * frame lessons sit in, so they stay an editable layer under the lessons and never
 * count as a collision; only an own block (time off) still competes with a lesson.
 */
export const toInstructorCalendarEvents = <
    TEvent extends Pick<
        SchoolCalendarEvent,
        | 'uuid'
        | 'type'
        | 'date'
        | 'startTime'
        | 'endTime'
        | 'isBlocking'
        | 'source'
        | 'instructorUuid'
    >,
>(
    events: readonly TEvent[],
    ctx: {
        selfScoped: boolean;
        weeklyAvailability: WeeklyAvailability | null;
        dateExceptions: AvailabilityDateException[];
    },
): TEvent[] =>
    events.map((event) =>
        isOwnWeeklyScheduleEditable(event, ctx) ||
        isOwnDateExceptionEditable(event, ctx)
            ? {
                  ...event,
                  visualRole:
                      event.isBlocking === false
                          ? ('background-overlay' as const)
                          : ('event' as const),
              }
            : event,
    );

export interface ScheduleDateExceptionEditSubmission {
    removeUuid: string;
    create: ScheduleDateExceptionPayload;
}

/** No single-exception PATCH on the backend, so an edit is a delete plus a create. */
export const buildDateExceptionEditSubmission = ({
    draft,
}: {
    draft: ScheduleCalendarEventDraft;
}): ScheduleDateExceptionEditSubmission => {
    const { event, newStartTime, newEndTime } = draft;
    return {
        removeUuid: event.uuid,
        create: {
            date: event.date,
            from: newStartTime,
            to: newEndTime,
            isAvailable: event.isBlocking === false,
            note: event.note ?? '',
        },
    };
};

/** Serializes a weekly grid into the FormData shape getWeeklyAvailabilityInput reads. */
export const buildWeeklyAvailabilityFormData = (
    schoolSlug: string,
    weekly: WeeklyAvailability,
): FormData => {
    const formData = new FormData();
    formData.append('schoolSlug', schoolSlug);
    for (const day of WEEKDAYS) {
        // eslint-disable-next-line security/detect-object-injection -- day is a typed DayOfWeek from the WEEKDAYS constant; not user-controlled
        const value = weekly[day];
        formData.append(`${day}.enabled`, String(value.enabled));
        value.ranges.forEach((range, index) => {
            formData.append(`${day}.ranges.${index}.from`, range.from);
            formData.append(`${day}.ranges.${index}.to`, range.to);
        });
    }
    return formData;
};
