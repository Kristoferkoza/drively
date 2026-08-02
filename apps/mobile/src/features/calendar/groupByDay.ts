import { type CalendarEvent, type CalendarLegendItem } from './api';

export type CalendarDay = { date: string; events: CalendarEvent[] };

/**
 * The types the calendar shows unless somebody asks for more (L26-MOB-D01).
 *
 * The backend marks the noisy layers `defaultHidden`: free slots, the school's
 * own availability and its blocked hours. On a laptop they are a background the
 * eye skips; on a phone they would be four fifths of the list, and the two
 * lessons somebody opened the screen for would be buried in it.
 */
export function defaultVisibleTypes(
    legend: readonly CalendarLegendItem[],
): string[] {
    return legend
        .filter((item) => !item.defaultHidden)
        .map((item) => item.type);
}

/**
 * Events as days, in order, with empty days left out.
 *
 * An empty day header is not information on a phone: the next heading already
 * says nothing happens until then, and printing "wtorek" over a gap makes the
 * list longer without making it say more.
 */
export function groupByDay(events: readonly CalendarEvent[]): CalendarDay[] {
    const days = new Map<string, CalendarEvent[]>();

    for (const event of events) {
        const day = days.get(event.date);
        if (day) day.push(event);
        else days.set(event.date, [event]);
    }

    return [...days.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, dayEvents]) => ({
            date,
            events: [...dayEvents].sort((a, b) =>
                a.startTime.localeCompare(b.startTime),
            ),
        }));
}

/**
 * Which course a row belongs to, or null when it belongs to none.
 *
 * The context kind is `course` and its uuid is the enrollment's, which is what
 * `/my-courses/{uuid}/` is addressed by. Checked against a live response rather
 * than guessed: an instructor's own schedule and the school's spare hours carry
 * `school` there, and following one of those would open somebody else's course.
 *
 * A row with no course stays a plain row. Only a lesson of the learner's own
 * course can be cancelled or answered, so only it gets a way in.
 */
export function getEventCourseUuid(event: CalendarEvent): string | null {
    if (event.sourceContextKind !== 'course') return null;
    return event.sourceContextUuid || null;
}
