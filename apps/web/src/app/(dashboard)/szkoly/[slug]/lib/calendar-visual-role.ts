import type {
    ScheduleCalendarEventPattern,
    ScheduleCalendarEventVisualRole,
} from '@/components/schedule-calendar';

import { getLessonCalendarEventPattern } from '@/lib/lesson/calendar-pattern';

import type { SchoolCalendarEvent } from './schemas/calendar';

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

// Keeping this in the school folder stops the shared calendar branching on
// Drively event names. Every resolved availability segment is a background wash;
// the tone on the event is what tells available from blocking.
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
