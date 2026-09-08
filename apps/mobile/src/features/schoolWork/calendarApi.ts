import { z } from 'zod';

import { fetchValidated } from '@/lib/api/client';

// The backend already merges lessons, bookable slots and availability blocks
// into display-ready events, so the agenda renders them directly and keeps only
// the compact subset it shows. `tone` stays a plain string, so a new backend
// tone degrades to the neutral fallback rather than crashing.
export const calendarEventSchema = z.object({
    type: z.string(),
    uuid: z.string(), // may be '' for non-persisted blocks
    date: z.string(), // 'YYYY-MM-DD'
    startTime: z.string(), // 'HH:MM'
    endTime: z.string(),
    title: z.string(),
    subtitle: z.string(),
    // Not decoration next to `statusLabel`: `build_school_calendar_range`
    // filters lessons by overlap alone, so a cancelled or expired lesson is in
    // the payload as `type: 'lesson'` exactly like a confirmed one. This is the
    // only field separating a drive that will happen from one called off, and
    // the week agenda's counters and its "next drive" marker both read it.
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
