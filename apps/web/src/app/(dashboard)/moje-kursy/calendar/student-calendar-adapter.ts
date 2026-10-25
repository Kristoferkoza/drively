import { addDays, endOfMonth, formatISO, max, startOfMonth } from 'date-fns';

import type {
    ScheduleCalendarEvent,
    ScheduleCalendarEventDetail,
    ScheduleCalendarEventTone,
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

export const studentCalendarLegendTones: ReadonlyMap<
    string,
    ScheduleCalendarEventTone
> = new Map(
    Object.entries({
        lesson: 'primary',
        bookable_slot: 'success',
    } satisfies Record<StudentCalendarEventType, ScheduleCalendarEventTone>),
);

/** Adds only what the reservation action needs, so the shared calendar stays domain-agnostic. */
export interface StudentScheduleCalendarEvent extends ScheduleCalendarEvent {
    bookableSlotUuid?: string;
    canReserve?: boolean;
    durationMinutes: number;
    durationPracticeUnits: number;
    vehicleName?: string;
    isOwnLesson?: boolean;
    canReschedule?: boolean;
    canCancel?: boolean;
    cancellationCost?: StudentLessonCancellationCost;
    freeChangeDeadlineAt?: Date;
}

const STUDENT_EVENT_KIND_LABELS: Record<StudentCalendarEventType, string> = {
    lesson: 'Jazda',
    bookable_slot: 'Wolny termin',
};

// The calendar range endpoint answers at most 31 days, so the search reaches that far.
const FREE_SLOT_SEARCH_DAYS = 30;

const toDateParam = (date: Date): string =>
    formatISO(date, { representation: 'date' });

/** Where the next free slot is looked for after a week without one: from the next day, or from today once that week is over. */
export const getNextFreeSlotSearchRange = (weekEnd: Date, today: Date) => {
    const dateFrom = max([addDays(weekEnd, 1), today]);

    return {
        dateFrom: toDateParam(dateFrom),
        dateTo: toDateParam(addDays(dateFrom, FREE_SLOT_SEARCH_DAYS)),
    };
};

/** The month the date picker shows, as the range the bookable days are asked for. */
export const getBookableDaysMonthRange = (month: Date) => ({
    dateFrom: toDateParam(startOfMonth(month)),
    dateTo: toDateParam(endOfMonth(month)),
});

const formatLessonDuration = (minutes: number): string => {
    if (minutes < 60) return `${minutes} min`;

    return formatPracticeHours(minutes / 60);
};

// The lesson being moved gives its hours back first, as the backend counts it
// inside the reschedule; compared in hundredths, the precision units have.
export const canReserveSlotForReschedule = ({
    slotUnits,
    bookableUnits,
    rescheduledUnits,
}: {
    slotUnits: number;
    bookableUnits: number;
    rescheduledUnits: number;
}): boolean =>
    Math.round(slotUnits * 100) <=
    Math.round((bookableUnits + rescheduledUnits) * 100);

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
        durationMinutes: event.durationMinutes,
        durationPracticeUnits: event.durationPracticeUnits,
        vehicleName: event.vehicleName,
        isOwnLesson: event.isOwnLesson,
        canReschedule: event.canReschedule,
        canCancel: event.canCancel,
        cancellationCost: event.cancellationCost,
        freeChangeDeadlineAt: event.freeChangeDeadlineAt,
    }));

/** Drawer detail rows: vehicle and duration; the instructor is in the sheet's summary. */
export const getStudentScheduleCalendarEventDetails = (
    event: StudentScheduleCalendarEvent,
): ScheduleCalendarEventDetail[] =>
    buildScheduleCalendarEventDetails([
        { label: 'Pojazd', value: event.vehicleName },
        {
            label: 'Długość jazdy',
            value: event.durationMinutes
                ? formatLessonDuration(event.durationMinutes)
                : undefined,
        },
    ]);
