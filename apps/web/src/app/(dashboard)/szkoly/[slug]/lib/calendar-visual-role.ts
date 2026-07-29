import type {
    ScheduleCalendarEventPattern,
    ScheduleCalendarEventVisualRole,
} from '@/components/schedule-calendar';

import { getLessonCalendarEventPattern } from '@/lib/lesson/calendar-pattern';

import type {
    SchoolCalendarEvent,
    SchoolCalendarEventType,
} from './calendar-schemas';

const backgroundCalendarEventTypes = new Set<SchoolCalendarEvent['type']>([]);

const backgroundOverlayCalendarEventTypes = new Set<
    SchoolCalendarEvent['type']
>(['instructor_availability']);

const schoolScheduleCalendarKindLabels: Record<
    SchoolCalendarEventType,
    string
> = {
    lesson: 'Lekcja',
    bookable_slot: 'Slot',
    school_extra_availability: 'Dodatkowa dostępność szkoły',
    instructor_availability: 'Grafik instruktora',
    school_unavailable: 'Niedostępność',
    instructor_unavailable: 'Niedostępność',
};

/**
 * Maps school-domain calendar event types to generic schedule-calendar layers.
 *
 * Keeping this decision in the school feature folder prevents the shared
 * calendar package from importing or branching on Drively-specific API event
 * names such as instructor availability or school unavailability.
 */
export const getSchoolScheduleCalendarVisualRole = (
    event: Pick<SchoolCalendarEvent, 'type'>,
): ScheduleCalendarEventVisualRole =>
    backgroundCalendarEventTypes.has(event.type)
        ? 'background'
        : backgroundOverlayCalendarEventTypes.has(event.type)
          ? 'background-overlay'
          : 'event';

/** Returns a short text label that helps distinguish calendar event kinds. */
export const getSchoolScheduleCalendarKindLabel = (
    event: Pick<SchoolCalendarEvent, 'type'>,
): string => schoolScheduleCalendarKindLabels[event.type];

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
