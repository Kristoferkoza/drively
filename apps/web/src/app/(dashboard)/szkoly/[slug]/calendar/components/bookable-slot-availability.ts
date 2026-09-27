import { formatIsoDate } from '@/lib/formatters/date';
import { isTimeHHmm, timeToMinutes } from '@/lib/time';

import type { SchoolCalendarEvent } from '../../lib/schemas/calendar';

export type BookableSlotAvailabilityStatusKind =
    'success' | 'warning' | 'destructive' | 'muted';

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
    /** `YYYY-MM-DD` in the school's zone; defaults to now. */
    today?: string;
}

const isAvailabilitySegmentEvent = (event: SchoolCalendarEvent): boolean =>
    event.type === 'availability_segment' && event.isBlocking === false;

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
    event.isBlocking !== false;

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
    today = formatIsoDate(new Date()),
}: GetBookableSlotAvailabilityStatusInput): BookableSlotAvailabilityStatus => {
    // A past day refuses the slot whatever its availability was, so that is the reason given.
    if (date < today) {
        return {
            kind: 'destructive',
            title: 'Ten dzień już minął',
            description:
                'Slot do rezerwacji wystawia się na dzisiaj albo na później. Wybierz inną datę.',
        };
    }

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

    const availabilityEvents = relevantEvents.filter(
        isAvailabilitySegmentEvent,
    );

    if (availabilityEvents.length === 0) {
        return {
            kind: 'warning',
            title: 'Brak dostępności w tym dniu',
            description:
                'Nie znaleziono dostępności instruktora dla tego dnia. Taki termin może zostać odrzucony przy zapisie.',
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
