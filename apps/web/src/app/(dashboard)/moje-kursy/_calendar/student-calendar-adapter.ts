import type {
    ScheduleCalendarEvent,
    ScheduleCalendarEventDetail,
    ScheduleCalendarLegendItem,
} from '@/components/schedule-calendar';

import {
    getLessonCalendarEventPattern,
    lessonCalendarPatternLegend,
} from '@/lib/lesson/calendar-pattern';

import type {
    StudentCalendarEvent,
    StudentCalendarEventType,
} from './student-calendar-schemas';

/**
 * Student calendar event enriched with reservation metadata.
 *
 * It keeps the generic `ScheduleCalendarEvent` contract used by the shared
 * calendar and adds only the fields the learner reservation action needs, so the
 * calendar component stays domain-agnostic while the booking flow still works.
 */
export interface StudentScheduleCalendarEvent extends ScheduleCalendarEvent {
    bookableSlotUuid?: string;
    canReserve?: boolean;
    durationMinutes?: number;
    vehicleName?: string;
    proposalActionable?: boolean;
    isOwnLesson?: boolean;
}

const STUDENT_EVENT_KIND_LABELS: Record<StudentCalendarEventType, string> = {
    lesson: 'Jazda',
    bookable_slot: 'Wolny termin',
};

const formatLessonDuration = (minutes: number): string => {
    if (minutes < 60) return `${minutes} min`;

    const hours = minutes / 60;
    return `${Number.isInteger(hours) ? hours : hours.toFixed(1)} h`;
};

/** Maps the learner range read model onto the shared calendar event contract. */
export const toStudentScheduleCalendarEvents = (
    events: readonly StudentCalendarEvent[],
): StudentScheduleCalendarEvent[] =>
    events.map((event) => ({
        uuid: event.uuid,
        type: event.type,
        date: event.date,
        startsAt: event.startsAt,
        startTime: event.startTime,
        endTime: event.endTime,
        title: event.title,
        subtitle: event.subtitle || undefined,
        kindLabel: STUDENT_EVENT_KIND_LABELS[event.type],
        status: event.status,
        statusLabel: event.statusLabel || undefined,
        tone: event.tone,
        note: event.note || undefined,
        instructorName: event.instructorName,
        isBlocking: event.isBlocking,
        // Stage 1 student calendar has no quiet availability background; both
        // lessons and bookable slots are concrete foreground cards.
        visualRole: 'event',
        pattern: getLessonCalendarEventPattern(event),
        bookableSlotUuid: event.bookableSlotUuid,
        canReserve: event.canReserve,
        durationMinutes:
            event.durationMinutes ??
            Math.round(
                (event.endsAt.getTime() - event.startsAt.getTime()) / 60_000,
            ),
        vehicleName: event.vehicleName,
        proposalActionable: event.proposalActionable,
        isOwnLesson: event.isOwnLesson,
    }));

/** Builds drawer detail rows highlighting vehicle, duration and category. */
export const getStudentScheduleCalendarEventDetails = (
    event: StudentScheduleCalendarEvent,
): ScheduleCalendarEventDetail[] => {
    const details: ScheduleCalendarEventDetail[] = [];

    if (event.instructorName) {
        details.push({ label: 'Instruktor', value: event.instructorName });
    }
    if (event.vehicleName) {
        details.push({ label: 'Pojazd', value: event.vehicleName });
    }
    if (event.durationMinutes) {
        details.push({
            label: 'Długość jazdy',
            value: formatLessonDuration(event.durationMinutes),
        });
    }

    return details;
};

/** Default legend for the learner calendar, plus the card-texture key. */
export const getStudentScheduleCalendarLegend = (
    legend: readonly { type: string; label: string }[],
): ScheduleCalendarLegendItem[] => [
    ...legend.map((item) => ({ type: item.type, label: item.label })),
    ...lessonCalendarPatternLegend,
];
