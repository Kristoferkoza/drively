import { ApiError } from '@/lib/api/client';
import { firstApiMessage } from '@/lib/api/errorMessage';
import { toISODate } from '@/lib/date';

import { type BookableSlots } from './api';

const WINDOW_DAYS = 30;

/**
 * A thirty-day window, counted from today and shifted a whole window at a time.
 *
 * Booking is asked as "when is the soonest", so the window rolls forward rather
 * than following the calendar - a month grid would open on days that already
 * happened. Thirty days is also the widest the endpoint accepts in one call,
 * which is why looking further means asking again rather than asking for more.
 *
 * `offset` 0 starts today; 1 starts the day after this window ends, so the two
 * never overlap and no slot is offered twice.
 */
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

/**
 * "30.07": one day, short enough for a label with no room for the year.
 *
 * Exported rather than kept private to `formatWindow`, because the booking
 * header states the first free opening in the same form as the window it was
 * found in. Two copies of this would drift apart the day the format changes.
 */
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

/**
 * The soonest opening the payload offers, or null when it offers none.
 *
 * It is the first slot of the first day that has one, in the order the endpoint
 * sent them, which is exactly the tile at the top of the list. Nothing is
 * sorted or ranked here on purpose: a header that ordered the days itself could
 * name a time the reader then cannot find on the screen under it.
 */
export function firstBookableSlot(slots: BookableSlots): SoonestSlot | null {
    for (const day of slots.days) {
        const first = day.slots[0];
        if (first) return { date: day.date, startTime: first.startTime };
    }
    return null;
}

export type BookingEmptyReason = 'not-enough-hours' | 'no-slots' | null;

/**
 * Why there is nothing to book, when there is nothing to book.
 *
 * The endpoint answers an over-long request with an empty `days` list rather
 * than an error, so "no free slots" and "not enough hours left for a lesson
 * this long" arrive looking identical. Telling the learner to wait for the
 * school when the real fix is picking a shorter lesson would send them to the
 * wrong place.
 */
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

/**
 * What went wrong with a reservation, in a sentence the learner can act on.
 *
 * The likely failure is not a bug: somebody else took the slot in the seconds
 * between loading the list and tapping it. The server settles that under a row
 * lock and says so, so its sentence beats any generic one.
 */
export function bookingErrorMessage(cause: unknown): string {
    const fallback = 'Nie udało się zarezerwować jazdy. Spróbuj ponownie.';
    if (!(cause instanceof ApiError)) return fallback;

    const message = firstApiMessage(cause.data);
    if (message) return message;

    if (cause.status === 409 || cause.status === 400) {
        return 'Ten termin właśnie przestał być wolny. Wybierz inny.';
    }
    return cause.message || fallback;
}
