import { z } from 'zod';

import { fetchValidated } from '@/lib/api/client';

// The backend already merges lessons, slots and availability into display-ready
// events, so the agenda renders them directly. `tone` stays a plain string, so a new
// backend tone degrades to the neutral fallback rather than crashing.
export const calendarEventSchema = z.object({
    type: z.string(),
    uuid: z.string(), // may be '' for non-persisted blocks
    date: z.string(), // 'YYYY-MM-DD'
    startTime: z.string(), // 'HH:MM'
    endTime: z.string(),
    // From the two instants, so a lesson across a clock change keeps its real length.
    durationMinutes: z.number().int(),
    title: z.string(),
    subtitle: z.string(),
    // Not decoration next to `statusLabel`: the range builder filters lessons by
    // overlap alone, so a cancelled lesson arrives as a lesson exactly like a
    // confirmed one. This is the only field separating the two.
    status: z.string().default(''),
    statusLabel: z.string(),
    tone: z.string(),
});

export type CalendarEvent = z.infer<typeof calendarEventSchema>;

const calendarRangeSchema = z.object({
    events: z.array(calendarEventSchema),
});

export type CalendarRange = z.infer<typeof calendarRangeSchema>;

// dateFrom/dateTo are 'YYYY-MM-DD'; the backend caps the span at 31 days. No
// instructorUuid -> the backend scopes events to the caller's own calendar (a
// pure instructor) or a default instructor (a manager); the picker is a later PR.
export function fetchSchoolCalendarRange(
    schoolUuid: string,
    dateFrom: string,
    dateTo: string,
): Promise<CalendarRange> {
    const query = new URLSearchParams({ dateFrom, dateTo }).toString();
    return fetchValidated(
        calendarRangeSchema,
        `/api/v1/schools/memberships/${schoolUuid}/calendar/range/?${query}`,
    );
}
