import type {
    ScheduleCalendarEventPattern,
    ScheduleCalendarEventVisualRole,
} from '@/components/schedule-calendar';

import { getLessonCalendarEventPattern } from '@/lib/lesson/calendar-pattern';

import type { SchoolCalendarEvent } from './calendar-schemas';

const backgroundOverlayCalendarEventTypes = new Set<
    SchoolCalendarEvent['type']
>(['availability_segment']);

const staticCalendarEventKindLabels: Record<
    'lesson' | 'bookable_slot',
    string
> = {
    lesson: 'Lekcja',
    bookable_slot: 'Slot',
};

/**
 * Maps school-domain calendar event types to generic schedule-calendar layers.
 *
 * Keeping this decision in the school feature folder prevents the shared
 * calendar package from importing or branching on Drively-specific API event
 * names such as `availability_segment`.
 *
 * Every resolved availability segment (QA-001: one already-decided state per
 * range, not two competing raw records) is a background wash regardless of
 * whether it is available or blocking; the tone carried on the event itself
 * is what tells them apart (destructive red for a blocking segment, secondary
 * or success for an open one), the same way it always has.
 */
export const getSchoolScheduleCalendarVisualRole = (
    event: Pick<SchoolCalendarEvent, 'type'>,
): ScheduleCalendarEventVisualRole =>
    backgroundOverlayCalendarEventTypes.has(event.type)
        ? 'background-overlay'
        : 'event';

/** Returns a short text label that helps distinguish calendar event kinds. */
export const getSchoolScheduleCalendarKindLabel = (
    event: Pick<SchoolCalendarEvent, 'type' | 'isBlocking'>,
): string =>
    event.type === 'availability_segment'
        ? event.isBlocking
            ? 'Niedostępność'
            : 'Dostępność'
        : staticCalendarEventKindLabels[event.type];

/** Adds generic visual metadata expected by the global schedule calendar. */
export const withSchoolScheduleCalendarVisualRoles = <
    TEvent extends SchoolCalendarEvent,
>(
    events: readonly TEvent[],
): (TEvent & {
    visualRole: ScheduleCalendarEventVisualRole;
    kindLabel: string;
    pattern?: ScheduleCalendarEventPattern;
})[] =>
    events.map((event) => ({
        ...event,
        visualRole: getSchoolScheduleCalendarVisualRole(event),
        kindLabel: getSchoolScheduleCalendarKindLabel(event),
        pattern: getLessonCalendarEventPattern(event),
    }));
