import { isTimeHHmm, timeToMinutes } from '@/lib/time';

import type { SchoolCalendarEvent } from '../../lib/calendar-schemas';

export type BookableSlotAvailabilityStatusKind =
    | 'success'
    | 'warning'
    | 'destructive'
    | 'muted';

export interface BookableSlotAvailabilityStatus {
    kind: BookableSlotAvailabilityStatusKind;
    title: string;
    description: string;
}

interface GetBookableSlotAvailabilityStatusInput {
    calendarEvents: readonly SchoolCalendarEvent[];
    calendarInstructorUuid?: string;
    selectedInstructorUuid?: string;
    date: string;
    startTime: string;
    endTime: string;
}

const availabilityEventTypes = new Set<SchoolCalendarEvent['type']>([
    'school_availability',
    'instructor_availability',
]);

const formatEventRange = (
    event: Pick<SchoolCalendarEvent, 'startTime' | 'endTime'>,
) => `${event.startTime}-${event.endTime}`;

const overlapsRange = (
    event: Pick<SchoolCalendarEvent, 'startTime' | 'endTime'>,
    startMinutes: number,
    endMinutes: number,
) => {
    const eventStartMinutes = timeToMinutes(event.startTime);
    const eventEndMinutes = timeToMinutes(event.endTime);

    return eventStartMinutes < endMinutes && eventEndMinutes > startMinutes;
};

const containsRange = (
    event: Pick<SchoolCalendarEvent, 'startTime' | 'endTime'>,
    startMinutes: number,
    endMinutes: number,
) => {
    const eventStartMinutes = timeToMinutes(event.startTime);
    const eventEndMinutes = timeToMinutes(event.endTime);

    return eventStartMinutes <= startMinutes && eventEndMinutes >= endMinutes;
};

const isBlockingCalendarEvent = (event: SchoolCalendarEvent) =>
    !availabilityEventTypes.has(event.type) && event.isBlocking !== false;

const matchesDateAndInstructor = (
    event: SchoolCalendarEvent,
    date: string,
    instructorUuid?: string,
) =>
    event.date === date &&
    (event.instructorUuid === instructorUuid || event.instructorUuid === null);

export const getBookableSlotAvailabilityStatus = ({
    calendarEvents,
    calendarInstructorUuid,
    selectedInstructorUuid,
    date,
    startTime,
    endTime,
}: GetBookableSlotAvailabilityStatusInput): BookableSlotAvailabilityStatus => {
    if (
        calendarInstructorUuid &&
        selectedInstructorUuid &&
        selectedInstructorUuid !== calendarInstructorUuid
    ) {
        return {
            kind: 'muted',
            title: 'Podgląd dotyczy aktualnego grafiku',
            description:
                'Po zmianie instruktora system sprawdzi dostępność dopiero przy zapisie slotu.',
        };
    }

    if (!isTimeHHmm(startTime) || !isTimeHHmm(endTime)) {
        return {
            kind: 'muted',
            title: 'Uzupełnij zakres godzin',
            description:
                'Po wpisaniu poprawnych godzin pokażemy, czy zakres mieści się w dostępności.',
        };
    }

    const startMinutes = timeToMinutes(startTime);
    const endMinutes = timeToMinutes(endTime);

    if (endMinutes <= startMinutes) {
        return {
            kind: 'destructive',
            title: 'Niepoprawny zakres godzin',
            description:
                'Godzina zakończenia musi być późniejsza niż godzina rozpoczęcia.',
        };
    }

    const relevantEvents = calendarEvents.filter((event) =>
        matchesDateAndInstructor(event, date, selectedInstructorUuid),
    );
    const collidingEvent = relevantEvents.find(
        (event) =>
            isBlockingCalendarEvent(event) &&
            overlapsRange(event, startMinutes, endMinutes),
    );

    if (collidingEvent) {
        return {
            kind: 'destructive',
            title: 'Zakres koliduje z grafikiem',
            description: `Koliduje z wpisem: ${collidingEvent.title} (${formatEventRange(
                collidingEvent,
            )}).`,
        };
    }

    const availabilityEvents = relevantEvents.filter((event) =>
        availabilityEventTypes.has(event.type),
    );

    if (availabilityEvents.length === 0) {
        return {
            kind: 'warning',
            title: 'Brak dostępności w tym dniu',
            description:
                'Nie znaleziono dostępności instruktora lub szkoły dla tego dnia. Backend może odrzucić taki slot.',
        };
    }

    const containingAvailability = availabilityEvents.find((event) =>
        containsRange(event, startMinutes, endMinutes),
    );

    if (!containingAvailability) {
        return {
            kind: 'warning',
            title: 'Zakres poza dostępnością',
            description:
                'Wybrany zakres nie mieści się w widocznej dostępności. Zmień godziny albo sprawdź grafik instruktora.',
        };
    }

    return {
        kind: 'success',
        title: 'Zakres mieści się w dostępności',
        description: `Dostępność obejmuje ${formatEventRange(
            containingAvailability,
        )}.`,
    };
};
