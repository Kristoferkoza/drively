import { toISODate } from '@/lib/date';

const MONTHS_PL = [
    'styczeń',
    'luty',
    'marzec',
    'kwiecień',
    'maj',
    'czerwiec',
    'lipiec',
    'sierpień',
    'wrzesień',
    'październik',
    'listopad',
    'grudzień',
];

/**
 * A calendar month as the range the backend takes.
 *
 * The learner's calendar endpoint caps a request at 31 days, which is exactly
 * one month - so a month is both the natural unit to read and the largest one
 * that fits a single call.
 */
export type LessonMonth = {
    /** First day of the month, local. */
    start: Date;
    dateFrom: string;
    dateTo: string;
    label: string;
};

export function monthOf(date: Date): LessonMonth {
    const start = new Date(date.getFullYear(), date.getMonth(), 1);
    // Day 0 of the next month is the last day of this one, which is how the
    // length of February stays the calendar's problem rather than ours.
    const end = new Date(date.getFullYear(), date.getMonth() + 1, 0);

    return {
        start,
        dateFrom: toISODate(start),
        dateTo: toISODate(end),
        label: `${MONTHS_PL[start.getMonth()]} ${start.getFullYear()}`,
    };
}

export function shiftMonth(month: LessonMonth, by: number): LessonMonth {
    return monthOf(
        new Date(month.start.getFullYear(), month.start.getMonth() + by, 1),
    );
}
