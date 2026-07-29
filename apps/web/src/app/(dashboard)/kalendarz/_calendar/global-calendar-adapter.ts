import {
    formatScheduleCalendarDateParam,
    type ScheduleCalendarEvent,
    type ScheduleCalendarEventDetail,
    type ScheduleCalendarLegendItem,
} from '@/components/schedule-calendar';

import {
    getLessonCalendarEventPattern,
    lessonCalendarPatternLegend,
} from '@/lib/lesson/calendar-pattern';
import { appendQueryString, myCourseRoutes, schoolRoutes } from '@/lib/routes';

import type {
    UserCalendarEvent,
    UserCalendarRange,
} from './global-calendar-schemas';

const BACKGROUND_TYPES = new Set([
    'instructor_availability',
    'school_unavailable',
]);

export interface GlobalScheduleCalendarEvent extends ScheduleCalendarEvent {
    sourceContextKind: 'course' | 'school';
    sourceContextUuid: string;
}

/** Maps the aggregate read model onto the shared calendar event contract. */
export const toGlobalScheduleCalendarEvents = (
    events: readonly UserCalendarEvent[],
): GlobalScheduleCalendarEvent[] =>
    events.map((event) => ({
        uuid: event.uuid,
        type: event.type,
        date: event.date,
        startsAt: event.startsAt,
        startTime: event.startTime,
        endTime: event.endTime,
        title: event.title,
        subtitle: event.subtitle || undefined,
        status: event.status,
        statusLabel: event.statusLabel || undefined,
        tone: event.tone,
        note: event.note || undefined,
        instructorName: event.instructorName,
        isBlocking: event.isBlocking,
        visualRole: BACKGROUND_TYPES.has(event.type) ? 'background' : 'event',
        pattern: getLessonCalendarEventPattern(event),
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

/**
 * Strips the backend-only `defaultHidden` flag for the shared legend contract
 * and appends the read-only key for the two lesson-status textures.
 */
export const getGlobalScheduleCalendarLegend = (
    legend: UserCalendarRange['legend'],
): ScheduleCalendarLegendItem[] => [
    ...legend.map((item) => ({ type: item.type, label: item.label })),
    ...lessonCalendarPatternLegend,
];

/** Drawer detail rows: school, role and who runs the lesson. */
export const getGlobalScheduleCalendarEventDetails = (
    event: GlobalScheduleCalendarEvent,
): ScheduleCalendarEventDetail[] => {
    const details: ScheduleCalendarEventDetail[] = [];
    if (event.schoolName) {
        details.push({ label: 'Szkoła', value: event.schoolName });
    }
    if (event.roleLabel) {
        details.push({ label: 'Rola', value: event.roleLabel });
    }
    if (event.sourceLabel) {
        details.push({ label: 'Źródło', value: event.sourceLabel });
    }
    if (event.instructorName) {
        details.push({ label: 'Instruktor', value: event.instructorName });
    }
    return details;
};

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
    // panel route resolves both (L26-STD-03), so the link works either way.
    return appendQueryString(
        schoolRoutes.lessonCalendar.format({
            schoolSlug: event.sourceContextUuid,
        }),
        new URLSearchParams({ dzien: day }),
    );
};
