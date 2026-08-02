import { z } from 'zod';

import { fetchValidated } from '@/lib/api/client';

/**
 * One calendar across every school this person belongs to (L26-MOB-D01).
 *
 * The learner's lessons, the free slots they may book, and - when the same
 * person also teaches - their instructor schedule. The backend merges them
 * because only it knows every membership; the phone would otherwise ask each
 * school separately and still not know when to stop.
 */
export const calendarEventSchema = z.object({
    type: z.string(),
    uuid: z.string().default(''),
    date: z.string(),
    startTime: z.string(),
    endTime: z.string(),
    title: z.string(),
    subtitle: z.string().default(''),
    status: z.string().default(''),
    statusLabel: z.string().default(''),
    tone: z.string().default('secondary'),
    schoolName: z.string().default(''),
    instructorName: z.string().default(''),
    // Which course this belongs to, when it belongs to one. It is how a row
    // reaches the screen that can cancel it or answer a proposal.
    sourceContextKind: z.string().default(''),
    sourceContextUuid: z.string().default(''),
});

export type CalendarEvent = z.infer<typeof calendarEventSchema>;

export const calendarLegendItemSchema = z.object({
    type: z.string(),
    label: z.string(),
    defaultHidden: z.boolean(),
});

export type CalendarLegendItem = z.infer<typeof calendarLegendItemSchema>;

const calendarRangeSchema = z.object({
    dateFrom: z.string(),
    dateTo: z.string(),
    timezone: z.string().default(''),
    events: z.array(calendarEventSchema),
    legend: z.array(calendarLegendItemSchema),
});

export type CalendarRange = z.infer<typeof calendarRangeSchema>;

/**
 * The backend refuses a window longer than 31 days, so the phone asks for two
 * weeks: far enough that "what is coming" is answered, short enough that the
 * screen is a list somebody can read rather than a month to scroll.
 */
export const CALENDAR_WINDOW_DAYS = 13;

export function buildCalendarRangePath(dateFrom: string, dateTo: string) {
    const query = new URLSearchParams({ dateFrom, dateTo });
    return `/api/v1/schools/calendar/range/?${query.toString()}`;
}

export function fetchCalendarRange(
    dateFrom: string,
    dateTo: string,
): Promise<CalendarRange> {
    return fetchValidated(
        calendarRangeSchema,
        buildCalendarRangePath(dateFrom, dateTo),
    );
}
