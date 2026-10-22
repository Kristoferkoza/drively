import {
    formatScheduleCalendarDateParam,
    type ScheduleCalendarEvent,
    type ScheduleCalendarEventDetail,
    type ScheduleCalendarEventTone,
} from '@/components/schedule-calendar';

import {
    buildScheduleCalendarEventDetails,
    toScheduleCalendarEventBase,
} from '@/lib/calendar/event-adapter';
import { appendQueryString, myCourseRoutes, schoolRoutes } from '@/lib/routes';

import type {
    UserCalendarEvent,
    UserCalendarRange,
} from './global-calendar-schemas';

// The school and instructor calendars already resolve availability into one
// `availability_segment` per range instead of competing raw records; this
// aggregate view keeps it a quiet background layer the same way.
const BACKGROUND_TYPES = new Set(['availability_segment']);

// Only the availability layer has a legend colour; the role-split lesson and slot types keep the neutral dot.
export const globalCalendarLegendTones: ReadonlyMap<
    string,
    ScheduleCalendarEventTone
> = new Map([['availability_segment', 'secondary']]);

export interface GlobalScheduleCalendarEvent extends ScheduleCalendarEvent {
    sourceContextKind: 'course' | 'school';
    sourceContextUuid: string;
}

/** Maps the aggregate read model onto the shared calendar event contract. */
export const toGlobalScheduleCalendarEvents = (
    events: readonly UserCalendarEvent[],
): GlobalScheduleCalendarEvent[] =>
    events.map((event) => ({
        ...toScheduleCalendarEventBase(event),
        visualRole: BACKGROUND_TYPES.has(event.type) ? 'background' : 'event',
        schoolName: event.schoolName,
        roleLabel: event.roleLabel,
        sourceLabel: event.sourceLabel,
        manageable: event.manageable,
        sourceContextKind: event.sourceContextKind,
        sourceContextUuid: event.sourceContextUuid,
    }));

/** Types the legend marks as hidden until the user opts in. */
export const getGlobalCalendarDefaultHiddenTypes = (
    legend: UserCalendarRange['legend'],
): string[] =>
    legend.filter((item) => item.defaultHidden).map((item) => item.type);

/** Drawer detail rows: school, role and source; the instructor is in the sheet's summary. */
export const getGlobalScheduleCalendarEventDetails = (
    event: GlobalScheduleCalendarEvent,
): ScheduleCalendarEventDetail[] =>
    buildScheduleCalendarEventDetails([
        { label: 'Szkoła', value: event.schoolName },
        { label: 'Rola', value: event.roleLabel },
        { label: 'Źródło', value: event.sourceLabel },
    ]);

/** Builds the deep-link back to the event's source context, focused on its day. */
export const getGlobalCalendarEventHref = (
    event: GlobalScheduleCalendarEvent,
): string => {
    const day = formatScheduleCalendarDateParam(new Date(event.startsAt));
    if (event.sourceContextKind === 'course') {
        return appendQueryString(
            myCourseRoutes.detailsBooking.format({
                courseUuid: event.sourceContextUuid,
            }),
            new URLSearchParams({ dzien: day }),
        );
    }
    // The aggregate calendar only carries the school uuid, not its slug; the
    // panel route resolves both, so the link works either way.
    return appendQueryString(
        schoolRoutes.lessonCalendar.format({
            schoolSlug: event.sourceContextUuid,
        }),
        new URLSearchParams({ dzien: day }),
    );
};
