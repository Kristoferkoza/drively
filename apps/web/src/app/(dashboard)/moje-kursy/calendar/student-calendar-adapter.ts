import type {
    ScheduleCalendarEvent,
    ScheduleCalendarEventDetail,
} from '@/components/schedule-calendar';

import {
    buildScheduleCalendarEventDetails,
    toScheduleCalendarEventBase,
} from '@/lib/calendar/event-adapter';
import { formatPracticeHours } from '@/lib/formatters/number';

import type {
    StudentCalendarEvent,
    StudentCalendarEventType,
    StudentLessonCancellationCost,
} from './student-calendar-schemas';

/** Adds only what the reservation action needs, so the shared calendar stays domain-agnostic. */
export interface StudentScheduleCalendarEvent extends ScheduleCalendarEvent {
    bookableSlotUuid?: string;
    canReserve?: boolean;
    durationMinutes?: number;
    vehicleName?: string;
    isOwnLesson?: boolean;
    canReschedule?: boolean;
    canCancel?: boolean;
    cancellationCost?: StudentLessonCancellationCost;
}

const STUDENT_EVENT_KIND_LABELS: Record<StudentCalendarEventType, string> = {
    lesson: 'Jazda',
    bookable_slot: 'Wolny termin',
};

const formatLessonDuration = (minutes: number): string => {
    if (minutes < 60) return `${minutes} min`;

    return formatPracticeHours(minutes / 60);
};

/** Maps the learner range read model onto the shared calendar event contract. */
export const toStudentScheduleCalendarEvents = (
    events: readonly StudentCalendarEvent[],
): StudentScheduleCalendarEvent[] =>
    events.map((event) => ({
        ...toScheduleCalendarEventBase(event),
        kindLabel: STUDENT_EVENT_KIND_LABELS[event.type],
        // Stage 1 student calendar has no quiet availability background; both
        // lessons and bookable slots are concrete foreground cards.
        visualRole: 'event',
        bookableSlotUuid: event.bookableSlotUuid,
        canReserve: event.canReserve,
        durationMinutes:
            event.durationMinutes ??
            Math.round(
                (event.endsAt.getTime() - event.startsAt.getTime()) / 60_000,
            ),
        vehicleName: event.vehicleName,
        isOwnLesson: event.isOwnLesson,
        canReschedule: event.canReschedule,
        canCancel: event.canCancel,
        cancellationCost: event.cancellationCost,
    }));

/** Builds drawer detail rows highlighting vehicle, duration and category. */
export const getStudentScheduleCalendarEventDetails = (
    event: StudentScheduleCalendarEvent,
): ScheduleCalendarEventDetail[] =>
    buildScheduleCalendarEventDetails([
        { label: 'Instruktor', value: event.instructorName },
        { label: 'Pojazd', value: event.vehicleName },
        {
            label: 'Długość jazdy',
            value: event.durationMinutes
                ? formatLessonDuration(event.durationMinutes)
                : undefined,
        },
    ]);
