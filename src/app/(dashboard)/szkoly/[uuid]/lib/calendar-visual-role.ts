import type { ScheduleCalendarEventVisualRole } from '@/components/schedule-calendar';

import type { SchoolCalendarEvent } from './calendar-schemas';

const backgroundCalendarEventTypes = new Set<SchoolCalendarEvent['type']>([
    'school_availability',
]);

const backgroundOverlayCalendarEventTypes = new Set<
    SchoolCalendarEvent['type']
>(['instructor_availability']);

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

/** Adds visual roles expected by the global schedule calendar. */
export const withSchoolScheduleCalendarVisualRoles = <
    TEvent extends SchoolCalendarEvent,
>(
    events: readonly TEvent[],
): (TEvent & { visualRole: ScheduleCalendarEventVisualRole })[] =>
    events.map((event) => ({
        ...event,
        visualRole: getSchoolScheduleCalendarVisualRole(event),
    }));
