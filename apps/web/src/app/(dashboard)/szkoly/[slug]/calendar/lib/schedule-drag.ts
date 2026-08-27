import type {
    ScheduleCalendarEvent,
    ScheduleCalendarEventDraft,
} from '@/components/schedule-calendar';

import type { AvailabilityDateException } from '@/lib/availability';
import {
    WEEKDAYS,
    timeToMinutes,
    type DayOfWeek,
    type WeeklyAvailability,
} from '@/lib/time';

export type ScheduleDragChoice = 'weekly' | 'oneTime';

interface ScheduleDateExceptionPayload {
    date: string;
    from: string;
    to: string;
    isAvailable: boolean;
    note: string;
}

export type ScheduleDragSubmission =
    | { kind: 'weekly'; weeklyAvailability: WeeklyAvailability }
    | { kind: 'exceptions'; exceptions: ScheduleDateExceptionPayload[] };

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

const weekdayOf = (date: string): DayOfWeek =>
    JS_DAY_TO_WEEKDAY[new Date(`${date}T00:00:00`).getDay()];

interface TimeSpan {
    from: string;
    to: string;
}

/**
 * Interval difference a − b, returning the (at most two) sub-spans of `a` not
 * covered by `b`. Endpoints are reused verbatim from the inputs, so no minutes
 * → "HH:mm" reformatting is needed. Empty (touching/degenerate) pieces are
 * dropped.
 */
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
    event: ScheduleCalendarEvent,
    ctx: { selfScoped: boolean; weeklyAvailability: WeeklyAvailability | null },
): boolean => {
    if (
        !ctx.selfScoped ||
        !ctx.weeklyAvailability ||
        event.type !== 'availability_segment' ||
        // Excludes a blocking segment (e.g. an urlop) up front, so one that
        // coincidentally shares a weekly range's exact hours is never treated
        // as that weekly block. Below, the exact (from, to) match against the
        // *stored* weekly range also rejects a segment the calendar narrowed
        // to a fragment because something else partially overrides it - the
        // drag can only ever apply to the whole stored range, never a slice.
        event.isBlocking !== false ||
        // A school-level segment (instructorUuid: null) is never "this
        // instructor's own" schedule, even if its hours happen to coincide
        // with one of their weekly ranges - the four raw types used to keep
        // these apart on type alone, the unified type no longer does.
        (event as { instructorUuid?: string | null }).instructorUuid === null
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

/** Maps a confirmed drag into the payload for the chosen persistence path. */
export const buildScheduleDragSubmission = ({
    draft,
    choice,
    weeklyAvailability,
}: {
    draft: ScheduleCalendarEventDraft;
    choice: ScheduleDragChoice;
    weeklyAvailability: WeeklyAvailability;
}): ScheduleDragSubmission => {
    const { event, newStartTime, newEndTime } = draft;

    if (choice === 'weekly') {
        const weekday = weekdayOf(event.date);
        // eslint-disable-next-line security/detect-object-injection -- weekday is a typed DayOfWeek derived from the event date; not user-controlled
        const day = weeklyAvailability[weekday];
        const ranges = day.ranges.map((range) =>
            range.from === event.startTime && range.to === event.endTime
                ? { from: newStartTime, to: newEndTime }
                : range,
        );
        return {
            kind: 'weekly',
            weeklyAvailability: {
                ...weeklyAvailability,
                [weekday]: { ...day, ranges },
            },
        };
    }

    // oneTime: apply only the DELTA against the weekly base for this date, so
    // the exceptions never overlap (the backend rejects overlapping ranges).
    // - vacated part (original − new) → closures (isAvailable: false)
    // - gained part  (new − original) → extras  (isAvailable: true)
    // Both are subsets of disjoint sets, so the whole batch is pairwise disjoint.
    const original: TimeSpan = { from: event.startTime, to: event.endTime };
    const next: TimeSpan = { from: newStartTime, to: newEndTime };
    const exceptions: ScheduleDateExceptionPayload[] = [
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
    return { kind: 'exceptions', exceptions };
};

/**
 * True when this is one of the instructor's own date-exception blocks (leave /
 * unavailability or a one-off extra availability) editable directly on the
 * self-scoped calendar. Weekly-derived blocks are handled by
 * isOwnWeeklyScheduleEditable instead; lessons and other viewers are excluded.
 *
 * The (from, to) match against the *loaded* exception, not just its uuid,
 * matters since the calendar segment may be narrower than the exception's own
 * stored range when something else partially overrides it: dragging a
 * fragment would delete the whole exception (`buildDateExceptionEditSubmission`
 * removes by uuid) and only recreate the dragged slice, silently losing the
 * rest of it.
 */
export const isOwnDateExceptionEditable = (
    event: ScheduleCalendarEvent,
    ctx: {
        selfScoped: boolean;
        dateExceptions: AvailabilityDateException[];
    },
): boolean =>
    ctx.selfScoped &&
    (event as { source?: string }).source === 'availability_exception' &&
    event.type === 'availability_segment' &&
    ctx.dateExceptions.some(
        (exception) =>
            exception.uuid === event.uuid &&
            exception.from === event.startTime &&
            exception.to === event.endTime,
    );

export interface ScheduleDateExceptionEditSubmission {
    removeUuid: string;
    create: ScheduleDateExceptionPayload;
}

/**
 * Maps a confirmed date-exception drag into a delete-old + create-new pair. The
 * backend has no single-exception PATCH, so an edit re-creates the exception at
 * the new range while preserving its kind (isAvailable), note and date.
 */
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
