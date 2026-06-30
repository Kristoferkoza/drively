import type {
    ScheduleCalendarEvent,
    ScheduleCalendarEventDraft,
} from '@/components/schedule-calendar';

import { WEEKDAYS, type DayOfWeek, type WeeklyAvailability } from '@/lib/time';

export type GrafikDragChoice = 'weekly' | 'oneTime';

export interface GrafikDateExceptionPayload {
    date: string;
    from: string;
    to: string;
    isAvailable: boolean;
    note: string;
}

export type GrafikDragSubmission =
    | { kind: 'weekly'; weeklyAvailability: WeeklyAvailability }
    | { kind: 'exceptions'; exceptions: GrafikDateExceptionPayload[] };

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

/** True when this is the instructor's own weekly-derived availability block. */
export const isOwnWeeklyGrafikEditable = (
    event: ScheduleCalendarEvent,
    ctx: { selfScoped: boolean; weeklyAvailability: WeeklyAvailability | null },
): boolean => {
    if (
        !ctx.selfScoped ||
        !ctx.weeklyAvailability ||
        event.type !== 'instructor_availability'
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
export const buildGrafikDragSubmission = ({
    draft,
    choice,
    weeklyAvailability,
}: {
    draft: ScheduleCalendarEventDraft;
    choice: GrafikDragChoice;
    weeklyAvailability: WeeklyAvailability;
}): GrafikDragSubmission => {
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

    return {
        kind: 'exceptions',
        exceptions: [
            {
                date: event.date,
                from: event.startTime,
                to: event.endTime,
                isAvailable: false,
                note: '',
            },
            {
                date: event.date,
                from: newStartTime,
                to: newEndTime,
                isAvailable: true,
                note: '',
            },
        ],
    };
};

/** Serializes a weekly grid into the FormData shape getWeeklyAvailabilityInput reads. */
export const buildWeeklyAvailabilityFormData = (
    schoolUuid: string,
    weekly: WeeklyAvailability,
): FormData => {
    const formData = new FormData();
    formData.append('schoolUuid', schoolUuid);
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
