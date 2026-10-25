import { ApiError } from '@/lib/api/client';
import { refusalText } from '@/lib/api/errorBody';
import { toISODate } from '@/lib/date';

import { type BookableSlots } from './api';

const WINDOW_DAYS = 30;

// A thirty-day window from today, because booking is asked as when is the soonest
// and a month grid would open on days that already happened. Thirty is also the
// widest the endpoint accepts. Offset 1 starts the day after, so nothing repeats.
export function bookingWindow(
    today: Date,
    offset = 0,
): { dateFrom: string; dateTo: string } {
    const startDay = today.getDate() + offset * (WINDOW_DAYS + 1);
    const start = new Date(today.getFullYear(), today.getMonth(), startDay);
    const end = new Date(
        today.getFullYear(),
        today.getMonth(),
        startDay + WINDOW_DAYS,
    );

    return { dateFrom: toISODate(start), dateTo: toISODate(end) };
}

// Exported rather than kept private to `formatWindow`, because the booking
// header states the first free opening in the same form as its window.
export function shortDate(iso: string): string {
    return `${iso.slice(8, 10)}.${iso.slice(5, 7)}`;
}

/** "30.07 - 29.08" for the window header. */
export function formatWindow(window: {
    dateFrom: string;
    dateTo: string;
}): string {
    return `${shortDate(window.dateFrom)} - ${shortDate(window.dateTo)}`;
}

type SoonestSlot = { date: string; startTime: string };

// The first slot of the first day that has one, in the order the endpoint sent
// them. Nothing is sorted or ranked here on purpose: a header that ordered the
// days itself could name a time the reader cannot find on the screen below.
export function firstBookableSlot(slots: BookableSlots): SoonestSlot | null {
    for (const day of slots.days) {
        const first = day.slots[0];
        if (first) return { date: day.date, startTime: first.startTime };
    }
    return null;
}

export type BookingEmptyReason = 'not-enough-hours' | 'no-slots' | null;

// The endpoint answers an over-long request with an empty days list rather than an
// error, so no free slots and not enough hours left arrive looking identical.
// Telling the learner to wait for the school would send them to the wrong place.
export function getBookingEmptyReason(
    slots: BookableSlots,
): BookingEmptyReason {
    const hasSlots = slots.days.some((day) => day.slots.length > 0);
    if (hasSlots) return null;

    return slots.durationPracticeUnits > slots.bookablePracticeUnits
        ? 'not-enough-hours'
        : 'no-slots';
}

/** Hours left to book, in the Polish decimal form ("1,5 h"). */
export function formatBookableHours(units: number): string {
    const rounded = Math.round(units * 10) / 10;
    return `${String(rounded).replace('.', ',')} h`;
}

// The web's sentences word for word, so both clients state one policy. Nothing
// while the hours are unknown: a guessed window would be a promise.
export function bookingPolicyNote(hours: number | undefined): string {
    if (hours === undefined) return '';
    const window =
        hours === 0
            ? 'do jej startu'
            : `najpóźniej ${hours} godz. przed startem`;
    return ` Możesz odwołać lub przełożyć jazdę ${window}. Później godziny tej jazdy przepadają.`;
}

// The likely failure is not a bug: somebody took the slot between loading the
// list and tapping it. The server settles that under a row lock and says so,
// so its sentence beats any generic one.
export function bookingErrorMessage(cause: unknown): string {
    const fallback = 'Nie udało się zarezerwować jazdy. Spróbuj ponownie.';
    if (!(cause instanceof ApiError)) return fallback;

    const message = refusalText(cause);
    if (message) return message;

    if (cause.status === 409 || cause.status === 400) {
        return 'Ten termin właśnie przestał być wolny. Wybierz inny.';
    }
    return cause.message || fallback;
}
